import { supabase, isSupabaseConfigured } from "@/integrations/supabase/client";
import { RealtimeChannel } from "@supabase/supabase-js";
import { generateWinningCombinations } from "@/lib/gameAI";
import { generateSecureRoomCode, sanitizeTextInput } from "@/lib/resilience";

export interface GameMatch {
  id: string;
  room_code: string;
  player_x_id: string | null;
  player_o_id: string | null;
  player_x_name: string;
  player_o_name: string | null;
  board: string[];
  current_turn: string;
  winner: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

// Get current authenticated user ID
export const getAuthUserId = async (): Promise<string | null> => {
  if (!isSupabaseConfigured) return null;
  try {
    const { data: { user } } = await supabase.auth.getUser();
    return user?.id || null;
  } catch {
    return null;
  }
};

// Generate a cryptographically random 6-character room code
export const generateRoomCode = (): string => {
  return generateSecureRoomCode(6);
};

// Derive board size and win length from board array length
export const getBoardSizeFromBoard = (board: string[]): number => {
  return Math.round(Math.sqrt(board.length));
};

export const getWinLengthFromSize = (size: number): number => {
  if (size === 3) return 3;
  if (size === 4) return 4;
  return 5;
};

// Create empty board for given size
const createEmptyOnlineBoard = (size: number): string[] => {
  return Array(size * size).fill('');
};

// Create a new game room (requires authentication)
export const createRoom = async (playerName: string, boardSize: number = 3): Promise<GameMatch | null> => {
  const userId = await getAuthUserId();
  if (!userId) {
    console.error('User must be authenticated to create a room');
    return null;
  }
  
  const safeBoardSize = [3, 4, 5].includes(boardSize) ? boardSize : 3;
  const safePlayerName = sanitizeTextInput(playerName, 40) || 'Player';
  const roomCode = generateRoomCode();
  const board = createEmptyOnlineBoard(safeBoardSize);
  
  const { data, error } = await supabase
    .from('game_matches')
    .insert({
      room_code: roomCode,
      player_x_id: userId,
      player_x_name: safePlayerName,
      board: board,
      status: 'waiting'
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating room:', error);
    return null;
  }

  return data as GameMatch;
};

export interface JoinRoomResult {
  match: GameMatch | null;
  error?: string;
  isOwnRoom?: boolean;
}

// Join an existing room with detailed user-friendly validation feedback
export const joinRoomWithResult = async (roomCode: string, playerName: string): Promise<JoinRoomResult> => {
  const userId = await getAuthUserId();
  if (!userId) {
    return { match: null, error: 'Please wait a moment for online sign-in and try again.' };
  }

  const normalizedCode = roomCode.trim().toUpperCase();
  if (normalizedCode.length !== 6) {
    return { match: null, error: 'Please enter a valid 6-character room code.' };
  }
  
  const { data: existingRoom, error: fetchError } = await supabase
    .from('game_matches')
    .select('*')
    .eq('room_code', normalizedCode)
    .maybeSingle();

  if (fetchError) {
    return { match: null, error: 'Could not look up room right now. Please try again.' };
  }

  if (!existingRoom) {
    return { match: null, error: 'Room not found. Double-check the 6-character code.' };
  }

  if (existingRoom.player_x_id === userId) {
    if (existingRoom.status === 'waiting') {
      return {
        match: existingRoom as GameMatch,
        isOwnRoom: true,
        error: 'You created this room — share the code with a friend to join!',
      };
    }
    return { match: null, error: 'You are already the host of this match.' };
  }

  if (existingRoom.status !== 'waiting' || existingRoom.player_o_id) {
    return { match: null, error: 'This room is already full or has ended.' };
  }

  const safePlayerName = sanitizeTextInput(playerName, 40) || 'Player';

  const { data, error } = await supabase
    .from('game_matches')
    .update({
      player_o_id: userId,
      player_o_name: safePlayerName,
      status: 'playing'
    })
    .eq('room_code', normalizedCode)
    .eq('status', 'waiting')
    .is('player_o_id', null)
    .select()
    .single();

  if (error || !data) {
    return { match: null, error: 'Could not join this room. It may already be full.' };
  }

  return { match: data as GameMatch };
};

// Join an existing room (requires authentication)
export const joinRoom = async (roomCode: string, playerName: string): Promise<GameMatch | null> => {
  const result = await joinRoomWithResult(roomCode, playerName);
  return result.isOwnRoom ? null : result.match;
};

// Get a room by code
export const getRoom = async (roomCode: string): Promise<GameMatch | null> => {
  const normalizedCode = roomCode.trim().toUpperCase();
  const { data, error } = await supabase
    .from('game_matches')
    .select('*')
    .eq('room_code', normalizedCode)
    .maybeSingle();

  if (error || !data) {
    console.error('Error fetching room:', error);
    return null;
  }

  return data as GameMatch;
};

// Check for winner - supports any board size
const checkWinnerOnline = (board: string[]): string | null => {
  const size = getBoardSizeFromBoard(board);
  const winLength = getWinLengthFromSize(size);

  if (size === 3) {
    // Classic 3×3 check
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6]
    ];
    for (const [a, b, c] of lines) {
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return board[a];
      }
    }
    return null;
  }

  // NxN check
  const combos = generateWinningCombinations(size, winLength);
  for (const combo of combos) {
    const first = board[combo[0]];
    if (first && first !== '' && combo.every(i => board[i] === first)) {
      return first;
    }
  }
  return null;
};

// Make a move in the game (requires authentication)
export const makeMove = async (roomCode: string, index: number, player: string): Promise<boolean> => {
  const userId = await getAuthUserId();
  if (!userId) {
    console.error('User must be authenticated to make a move');
    return false;
  }
  
  const { data: room, error: fetchError } = await supabase
    .from('game_matches')
    .select('*')
    .eq('room_code', roomCode)
    .single();

  if (fetchError || !room) {
    console.error('Error fetching room for move:', fetchError);
    return false;
  }

  if (room.player_x_id !== userId && room.player_o_id !== userId) {
    console.error('User is not a player in this match');
    return false;
  }

  if (room.status !== 'playing' || room.current_turn !== player) {
    return false;
  }

  const newBoard = [...(room.board as string[])];
  if (index < 0 || index >= newBoard.length || newBoard[index] !== '') {
    return false;
  }

  newBoard[index] = player;
  const nextTurn = player === 'X' ? 'O' : 'X';

  const winner = checkWinnerOnline(newBoard);
  const isDraw = !winner && newBoard.every(cell => cell !== '');

  const { data: updatedRows, error } = await supabase
    .from('game_matches')
    .update({
      board: newBoard,
      current_turn: nextTurn,
      winner: winner || (isDraw ? 'draw' : null),
      status: winner || isDraw ? 'finished' : 'playing'
    })
    .eq('room_code', roomCode)
    .eq('status', 'playing')
    .eq('current_turn', player)
    .select('id');

  if (error || !updatedRows || updatedRows.length === 0) {
    if (error) console.error('Error making move:', error);
    return false;
  }

  return true;
};

// Reset the game (for rematch) - preserves board size
export const resetGame = async (roomCode: string): Promise<boolean> => {
  // First get current board to know the size
  const room = await getRoom(roomCode);
  if (!room) return false;

  const size = getBoardSizeFromBoard(room.board);
  const emptyBoard = createEmptyOnlineBoard(size);

  const { error } = await supabase
    .from('game_matches')
    .update({
      board: emptyBoard,
      current_turn: 'X',
      winner: null,
      status: 'playing'
    })
    .eq('room_code', roomCode);

  if (error) {
    console.error('Error resetting game:', error);
    return false;
  }

  return true;
};

// Subscribe to room updates
export const subscribeToRoom = (
  roomCode: string,
  onUpdate: (match: GameMatch) => void
): RealtimeChannel => {
  const channel = supabase
    .channel(`room-${roomCode}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'game_matches',
        filter: `room_code=eq.${roomCode}`
      },
      (payload) => {
        if (payload.new) {
          onUpdate(payload.new as GameMatch);
        }
      }
    )
    .subscribe();

  return channel;
};

// Unsubscribe from room
export const unsubscribeFromRoom = (channel: RealtimeChannel) => {
  supabase.removeChannel(channel);
};

// Leave/delete a room
export const leaveRoom = async (roomCode: string): Promise<void> => {
  await supabase
    .from('game_matches')
    .delete()
    .eq('room_code', roomCode);
};

// ===================== MATCHMAKING QUEUE =====================

interface MatchmakingEntry {
  id: string;
  player_id: string;
  player_name: string;
  matched_room_code: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

// Join matchmaking queue (requires authentication)
export const joinMatchmaking = async (playerName: string, boardSize: number = 3): Promise<MatchmakingEntry | null> => {
  const { data, error } = await supabase.rpc('join_matchmaking', {
    p_player_name: playerName,
    p_board_size: boardSize,
  });
  if (error) {
    console.error('Error joining matchmaking:', error);
    return null;
  }

  return data;
};

// Subscribe to matchmaking updates
export const subscribeToMatchmaking = async (
  onMatched: (roomCode: string) => void
): Promise<RealtimeChannel | null> => {
  const userId = await getAuthUserId();
  if (!userId) return null;
  
  const channel = supabase
    .channel(`matchmaking-${userId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'matchmaking_queue',
        filter: `player_id=eq.${userId}`
      },
      (payload) => {
        const entry = payload.new as MatchmakingEntry;
        if (entry.status === 'matched' && entry.matched_room_code) {
          onMatched(entry.matched_room_code);
        }
      }
    )
    .subscribe();

  return channel;
};

// Leave matchmaking queue
export const leaveMatchmaking = async (): Promise<void> => {
  const userId = await getAuthUserId();
  if (!userId) return;
  
  await supabase
    .from('matchmaking_queue')
    .delete()
    .eq('player_id', userId);
};

// Unsubscribe from matchmaking
export const unsubscribeFromMatchmaking = (channel: RealtimeChannel): void => {
  supabase.removeChannel(channel);
};
