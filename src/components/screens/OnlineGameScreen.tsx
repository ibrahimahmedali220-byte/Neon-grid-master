import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Wifi, WifiOff, LogOut, Mic, MicOff, Video, VideoOff } from 'lucide-react';
import GameBoard from '../game/GameBoard';
import ResultPopup from '../game/ResultPopup';
import NeonButton from '../game/NeonButton';
import ChatBox from '../game/ChatBox';
import VSScreen from './VSScreen';
import {
  GameMatch,
  getAuthUserId,
  makeMove,
  resetGame,
  subscribeToRoom,
  unsubscribeFromRoom,
  getRoom,
  leaveRoom,
  getBoardSizeFromBoard,
  getWinLengthFromSize
} from '@/lib/multiplayerStore';
import { getGameState, addGameResult, updateSessionWins, addCoins, spendCoins } from '@/lib/gameStore';
import { soundSystem } from '@/lib/soundSystem';
import { getOrCreateProfile, getProfileByUserId, type Profile } from '@/lib/socialStore';
import { generateWinningCombinations } from '@/lib/gameAI';
import type { Board, Player } from '@/lib/gameAI';
import { RealtimeChannel } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { voiceChat } from '@/lib/voiceChat';
import VideoCallOverlay from '../game/VideoCallOverlay';
import { sanitizeTextInput } from '@/lib/resilience';

const REACTION_EMOJIS = ['🔥', '👏', '😂', '😱', '💪', '🎯'];

interface FloatingReaction {
  id: string;
  emoji: string;
  senderName: string;
  fromMe: boolean;
  offsetX: number;
}

interface OnlineGameScreenProps {
  initialMatch: GameMatch;
  isHost: boolean;
  coinBet?: number;
  onBack: () => void;
  onGameEnd?: (result: 'win' | 'loss' | 'draw') => void;
  onCoinsChange?: () => void;
  sessionWins: { player: number; opponent: number };
}

const OnlineGameScreen: React.FC<OnlineGameScreenProps> = ({
  initialMatch,
  isHost,
  coinBet = 0,
  onBack,
  onGameEnd,
  onCoinsChange,
  sessionWins
}) => {
  const [match, setMatch] = useState<GameMatch>(initialMatch);
  const [showResult, setShowResult] = useState(false);
  const [connected, setConnected] = useState(true);
  const [waiting, setWaiting] = useState(initialMatch.status === 'waiting');
  const [showVS, setShowVS] = useState(initialMatch.status === 'playing');
  const [channel, setChannel] = useState<RealtimeChannel | null>(null);
  const [resultHandled, setResultHandled] = useState(false);
  const [myProfile, setMyProfile] = useState<Profile | null>(null);
  const [opponentProfile, setOpponentProfile] = useState<Profile | null>(null);
  const [micOn, setMicOn] = useState(false);
  const [voiceConnected, setVoiceConnected] = useState(false);
  const [videoOn, setVideoOn] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);
  const waitingRef = useRef(waiting);
  const betChargedRef = useRef(false);
  const reactionChannelRef = useRef<RealtimeChannel | null>(null);
  const lastReactionAtRef = useRef(0);

  useEffect(() => {
    waitingRef.current = waiting;
  }, [waiting]);

  // Charge coin bet once match starts playing
  useEffect(() => {
    if (coinBet > 0 && match.status === 'playing' && !betChargedRef.current) {
      const updated = spendCoins(coinBet);
      if (updated) {
        betChargedRef.current = true;
        onCoinsChange?.();
      }
    }
  }, [coinBet, match.status, onCoinsChange]);

  const gameState = getGameState();
  const mySymbol = isHost ? 'X' : 'O';
  const opponentSymbol = isHost ? 'O' : 'X';
  const isMyTurn = match.current_turn === mySymbol && match.status === 'playing';
  const myName = isHost ? match.player_x_name : match.player_o_name;
  const opponentName = isHost ? match.player_o_name : match.player_x_name;

  // Load profiles
  useEffect(() => {
    getOrCreateProfile(myName || 'Player').then(p => setMyProfile(p));
  }, [myName]);

  // Init voice/video chat
  useEffect(() => {
    const initVoice = async () => {
      const userId = await getAuthUserId();
      if (userId) {
        voiceChat.init(
          initialMatch.room_code,
          userId,
          (active) => setVoiceConnected(active),
          (stream) => setRemoteStream(stream),
          (stream) => setLocalStream(stream)
        );
      }
    };
    initVoice();
    return () => { voiceChat.destroy(); };
  }, [initialMatch.room_code]);

  useEffect(() => {
    const opponentId = isHost ? match.player_o_id : match.player_x_id;
    if (opponentId) {
      getProfileByUserId(opponentId).then(p => setOpponentProfile(p));
    }
  }, [match.player_o_id, match.player_x_id, isHost]);


  const convertBoard = (board: string[]): Board => {
    return board.map(cell => {
      if (cell === 'X') return 'X';
      if (cell === 'O') return 'O';
      return null;
    }) as Board;
  };

  // Get winning line - supports any board size
  const getWinningLine = useCallback((): number[] | null => {
    const size = getBoardSizeFromBoard(match.board);
    const winLength = getWinLengthFromSize(size);

    if (size === 3) {
      const lines = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6]
      ];
      for (const [a, b, c] of lines) {
        if (match.board[a] && match.board[a] === match.board[b] && match.board[a] === match.board[c]) {
          return [a, b, c];
        }
      }
      return null;
    }

    const combos = generateWinningCombinations(size, winLength);
    for (const combo of combos) {
      const first = match.board[combo[0]];
      if (first && first !== '' && combo.every(i => match.board[i] === first)) {
        return combo;
      }
    }
    return null;
  }, [match.board]);

  // Subscribe to room updates (stable subscription without depending on waiting)
  useEffect(() => {
    const ch = subscribeToRoom(match.room_code, (updatedMatch) => {
      setMatch(updatedMatch);
      setConnected(true);

      if (updatedMatch.status === 'playing' && waitingRef.current) {
        setWaiting(false);
        setShowVS(true);
      }

      // Reset result popup state when rematch starts on either player's screen
      if (!updatedMatch.winner && updatedMatch.status === 'playing') {
        setShowResult(false);
        setResultHandled(false);
      }

      // Play move sound when opponent makes a move
      if (updatedMatch.current_turn === mySymbol && updatedMatch.status === 'playing') {
        soundSystem.playMove();
      }
    });

    setChannel(ch);

    // Fetch initial state
    getRoom(match.room_code).then((room) => {
      if (room) {
        setMatch(room);
        if (room.status === 'playing' && waitingRef.current) {
          setWaiting(false);
          setShowVS(true);
        }
      }
    });

    return () => {
      if (ch) {
        unsubscribeFromRoom(ch);
      }
    };
  }, [match.room_code, mySymbol]);

  const pushFloatingReaction = useCallback((emoji: string, senderName: string, fromMe: boolean) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const offsetX = Math.floor(Math.random() * 140) - 70;
    setReactions((prev) => [...prev.slice(-6), { id, emoji, senderName, fromMe, offsetX }]);
    window.setTimeout(() => {
      setReactions((prev) => prev.filter((r) => r.id !== id));
    }, 1800);
  }, []);

  // Subscribe to real-time reaction emoji broadcasts
  useEffect(() => {
    if (!isSupabaseConfigured) return;

    const reactionChannel = supabase.channel(`reactions-${match.room_code}`, {
      config: { broadcast: { self: false } },
    });

    reactionChannel
      .on('broadcast', { event: 'reaction' }, ({ payload }) => {
        if (!payload || typeof payload.emoji !== 'string' || !REACTION_EMOJIS.includes(payload.emoji)) return;
        const sender = typeof payload.senderName === 'string'
          ? sanitizeTextInput(payload.senderName, 32) || 'Opponent'
          : 'Opponent';
        pushFloatingReaction(payload.emoji, sender, false);
        soundSystem.playClick();
      })
      .subscribe();

    reactionChannelRef.current = reactionChannel;

    return () => {
      supabase.removeChannel(reactionChannel);
      reactionChannelRef.current = null;
    };
  }, [match.room_code, pushFloatingReaction]);

  const handleSendReaction = useCallback((emoji: string) => {
    const now = Date.now();
    if (now - lastReactionAtRef.current < 500) return;
    lastReactionAtRef.current = now;

    soundSystem.playClick();
    pushFloatingReaction(emoji, myName || 'You', true);

    if (reactionChannelRef.current) {
      reactionChannelRef.current.send({
        type: 'broadcast',
        event: 'reaction',
        payload: {
          emoji,
          senderName: myName || 'Player',
        },
      });
    }
  }, [myName, pushFloatingReaction]);

  // Handle game end
  useEffect(() => {
    if (match.winner && !showResult && !resultHandled) {
      const isWin = match.winner === mySymbol;
      const isDraw = match.winner === 'draw';
      const resultType: 'win' | 'loss' | 'draw' = isWin ? 'win' : isDraw ? 'draw' : 'loss';

      if (isWin) {
        soundSystem.playWin();
        if (coinBet > 0 && betChargedRef.current) {
          addCoins(coinBet * 2);
        }
      } else if (isDraw) {
        soundSystem.playDraw();
        if (coinBet > 0 && betChargedRef.current) {
          addCoins(coinBet);
        }
      } else {
        soundSystem.playLose();
      }

      betChargedRef.current = false;

      if (onGameEnd) {
        onGameEnd(resultType);
      } else {
        addGameResult(resultType, 'online');
        if (resultType !== 'draw') {
          updateSessionWins(resultType);
        }
      }
      onCoinsChange?.();

      setResultHandled(true);
      setTimeout(() => setShowResult(true), 500);
    }
  }, [match.winner, showResult, mySymbol, resultHandled, coinBet, onGameEnd, onCoinsChange]);

  const handleCellClick = async (index: number) => {
    if (!isMyTurn || match.board[index] !== '' || match.status !== 'playing') {
      return;
    }

    soundSystem.playMove();
    const success = await makeMove(match.room_code, index, mySymbol);
    if (!success) {
      toast.error('Failed to make move');
    }
  };

  const handleRematch = async () => {
    setShowResult(false);
    setResultHandled(false);
    const ok = await resetGame(match.room_code);
    if (ok) {
      toast.success('Rematch started!');
    }
  };

  const handleToggleMic = async () => {
    const result = await voiceChat.toggleMic();
    setMicOn(result);
    toast.success(result ? 'Microphone ON' : 'Microphone OFF');
  };

  const handleStartVideoCall = async () => {
    const result = await voiceChat.startVideoCall();
    if (result) {
      setVideoOn(true);
      setMicOn(true);
      toast.success('📹 Video call started!');
    } else {
      toast.error('Camera access denied');
    }
  };

  const handleEndVideoCall = () => {
    voiceChat.stopVideoCall();
    setVideoOn(false);
    setMicOn(false);
    setLocalStream(null);
    setRemoteStream(null);
    toast.success('Video call ended');
  };

  const handleLeave = async () => {
    voiceChat.destroy();
    if (channel) {
      unsubscribeFromRoom(channel);
    }
    if (reactionChannelRef.current) {
      supabase.removeChannel(reactionChannelRef.current);
      reactionChannelRef.current = null;
    }
    if (isHost && match.status === 'waiting') {
      await leaveRoom(match.room_code);
    }
    onBack();
  };

  const getResultText = () => {
    if (match.winner === 'draw') return 'Draw';
    if (match.winner === mySymbol) return 'You Win!';
    return `${opponentName} Wins!`;
  };

  const getResultType = (): 'win' | 'loss' | 'draw' => {
    if (match.winner === 'draw') return 'draw';
    if (match.winner === mySymbol) return 'win';
    return 'loss';
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen flex flex-col"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <motion.button
          onClick={handleLeave}
          className="p-3 rounded-xl bg-card/50 border border-border hover:bg-card/80 transition-colors"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </motion.button>

        <div className="flex items-center gap-2">
          {/* Video Call Toggle */}
          <motion.button
            onClick={videoOn ? handleEndVideoCall : handleStartVideoCall}
            className={`p-2 rounded-lg transition-colors ${
              videoOn ? 'bg-primary/20 border border-primary' : 'bg-card/50 border border-border'
            }`}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            {videoOn ? (
              <Video className="w-4 h-4 text-primary" />
            ) : (
              <VideoOff className="w-4 h-4 text-muted-foreground" />
            )}
          </motion.button>

          {/* Mic Toggle */}
          <motion.button
            onClick={handleToggleMic}
            className={`p-2 rounded-lg transition-colors ${
              micOn ? 'bg-primary/20 border border-primary' : 'bg-card/50 border border-border'
            }`}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            {micOn ? (
              <Mic className="w-4 h-4 text-primary" />
            ) : (
              <MicOff className="w-4 h-4 text-muted-foreground" />
            )}
          </motion.button>

          {connected ? (
            <Wifi className="w-5 h-5 text-green-400" />
          ) : (
            <WifiOff className="w-5 h-5 text-red-400" />
          )}
          <span className="text-sm font-mono text-muted-foreground">
            Room: {match.room_code}
          </span>
        </div>

        <div className="flex items-center gap-2 text-sm">
          <span className="text-primary font-bold">{sessionWins.player}</span>
          <span className="text-muted-foreground">-</span>
          <span className="text-secondary font-bold">{sessionWins.opponent}</span>
        </div>
      </div>

      {/* Player Info */}
      <div className="flex justify-between items-center p-4">
        <motion.div
          className={`flex items-center gap-3 p-3 rounded-xl ${
            match.current_turn === 'X' ? 'bg-primary/20 border border-primary' : 'bg-card/50'
          }`}
          animate={{ scale: match.current_turn === 'X' ? 1.02 : 1 }}
        >
          {/* Player X Avatar */}
          <div className="w-10 h-10 rounded-full overflow-hidden border-2"
            style={{ borderColor: 'hsl(var(--primary))', boxShadow: match.current_turn === 'X' ? '0 0 12px hsl(var(--primary) / 0.5)' : 'none' }}>
            {(isHost ? myProfile?.avatar_url : opponentProfile?.avatar_url) ? (
              <img
                src={(isHost ? myProfile?.avatar_url : opponentProfile?.avatar_url) || ''}
                alt={match.player_x_name}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-sm font-bold font-orbitron"
                style={{ background: 'hsl(var(--primary) / 0.2)', color: 'hsl(var(--primary))' }}>
                {match.player_x_name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          <div className="text-left">
            <p className="text-sm font-bold text-foreground">{match.player_x_name}</p>
            <p className="text-xs text-muted-foreground">{isHost ? '(You)' : ''}</p>
          </div>
        </motion.div>

        <span className="text-muted-foreground font-bold font-orbitron">VS</span>

        <motion.div
          className={`flex items-center gap-3 p-3 rounded-xl ${
            match.current_turn === 'O' ? 'bg-secondary/20 border border-secondary' : 'bg-card/50'
          }`}
          animate={{ scale: match.current_turn === 'O' ? 1.02 : 1 }}
        >
          <div className="text-right">
            <p className="text-sm font-bold text-foreground">{match.player_o_name || 'Waiting...'}</p>
            <p className="text-xs text-muted-foreground">{!isHost ? '(You)' : ''}</p>
          </div>
          {/* Player O Avatar */}
          <div className="w-10 h-10 rounded-full overflow-hidden border-2"
            style={{ borderColor: 'hsl(var(--secondary))', boxShadow: match.current_turn === 'O' ? '0 0 12px hsl(var(--secondary) / 0.5)' : 'none' }}>
            {(!isHost ? myProfile?.avatar_url : opponentProfile?.avatar_url) ? (
              <img
                src={(!isHost ? myProfile?.avatar_url : opponentProfile?.avatar_url) || ''}
                alt={match.player_o_name || 'Opponent'}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-sm font-bold font-orbitron"
                style={{ background: 'hsl(var(--secondary) / 0.2)', color: 'hsl(var(--secondary))' }}>
                {(match.player_o_name || '?').charAt(0).toUpperCase()}
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* VS Screen */}
      {showVS && (
        <VSScreen
          playerX={{
            name: match.player_x_name,
            avatarUrl: isHost ? myProfile?.avatar_url : opponentProfile?.avatar_url,
          }}
          playerO={{
            name: match.player_o_name || 'Player O',
            avatarUrl: !isHost ? myProfile?.avatar_url : opponentProfile?.avatar_url,
          }}
          onComplete={() => setShowVS(false)}
        />
      )}

      {/* Waiting Screen */}
      <AnimatePresence>
        {waiting && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 flex flex-col items-center justify-center gap-6 p-6"
          >
            <div className="relative">
              <motion.div
                className="w-24 h-24 rounded-full border-4 border-primary border-t-transparent"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              />
              <span className="absolute inset-0 flex items-center justify-center text-4xl">⏳</span>
            </div>
            <div className="text-center">
              <h2 className="text-2xl font-bold text-foreground mb-2">Waiting for opponent...</h2>
              <p className="text-muted-foreground">Share the room code with your friend</p>
              <p className="text-3xl font-mono font-bold text-primary mt-4" style={{ textShadow: '0 0 20px hsl(var(--primary))' }}>
                {match.room_code}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Game Board */}
      {!waiting && !showVS && (
        <>
          <div className="relative flex-1 flex flex-col items-center justify-center p-6">
            {/* Floating Live Reactions */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden flex items-center justify-center z-20">
              <AnimatePresence>
                {reactions.map((r) => (
                  <motion.div
                    key={r.id}
                    initial={{ opacity: 0, y: 40, x: r.offsetX, scale: 0.6 }}
                    animate={{ opacity: 1, y: -90, x: r.offsetX, scale: 1.25 }}
                    exit={{ opacity: 0, y: -140, scale: 0.9 }}
                    transition={{ duration: 1.4, ease: 'easeOut' }}
                    className="absolute flex flex-col items-center"
                  >
                    <span className="text-4xl drop-shadow-[0_0_12px_rgba(0,255,255,0.6)]">
                      {r.emoji}
                    </span>
                    <span className="text-[10px] font-orbitron px-1.5 py-0.5 rounded bg-background/80 border border-primary/40 text-foreground mt-0.5">
                      {r.fromMe ? 'You' : r.senderName}
                    </span>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            <motion.p
              className="text-lg font-bold mb-6"
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              {isMyTurn ? (
                <span className="text-primary">Your turn! ({mySymbol})</span>
              ) : (
                <span className="text-muted-foreground">Waiting for {opponentName}...</span>
              )}
            </motion.p>

            <GameBoard
              board={convertBoard(match.board)}
              onCellClick={handleCellClick}
              disabled={!isMyTurn || match.status !== 'playing'}
              winningLine={getWinningLine()}
              xColor={gameState.selectedXColor}
              oColor={gameState.selectedOColor}
              theme={gameState.selectedTheme}
              gridSize={getBoardSizeFromBoard(match.board)}
            />
          </div>

          {/* Live Reaction Bar & Controls */}
          <div className="flex flex-col items-center gap-3 px-6 pb-6 pt-2">
            <div className="flex items-center gap-2 glass-card px-3 py-1.5 rounded-full border border-border/80">
              {REACTION_EMOJIS.map((emoji) => (
                <motion.button
                  key={emoji}
                  type="button"
                  onClick={() => handleSendReaction(emoji)}
                  whileHover={{ scale: 1.2 }}
                  whileTap={{ scale: 0.85 }}
                  className="text-xl leading-none p-1 rounded-full hover:bg-primary/15 transition-colors"
                  aria-label={`Send ${emoji} reaction`}
                >
                  {emoji}
                </motion.button>
              ))}
            </div>

            <NeonButton
              onClick={handleLeave}
              variant="secondary"
              className="flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Leave
            </NeonButton>
          </div>
        </>
      )}

      {/* Chat Box - only show when game is active */}
      {!waiting && !showVS && match.player_o_name && (
        <ChatBox 
          roomCode={match.room_code} 
          playerName={myName || 'Player'} 
        />
      )}

      {/* Video Call Overlay */}
      <VideoCallOverlay
        localStream={localStream}
        remoteStream={remoteStream}
        isVideoOn={videoOn}
        onEndCall={handleEndVideoCall}
        onToggleMic={handleToggleMic}
        isMicOn={micOn}
      />

      {/* Result Popup */}
      <AnimatePresence>
        {showResult && (
          <ResultPopup
            result={getResultType()}
            opponent="online"
            modeLabel="Online Battle"
            winner={match.winner === 'draw' ? undefined : (match.winner === mySymbol ? 'X' : 'O')}
            onNewGame={handleRematch}
            onHome={handleLeave}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default OnlineGameScreen;
