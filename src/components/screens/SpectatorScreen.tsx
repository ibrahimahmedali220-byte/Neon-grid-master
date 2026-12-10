import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Eye, Users, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import GameBoard from '../game/GameBoard';
import NeonButton from '../game/NeonButton';
import { generateWinningCombinations } from '@/lib/gameAI';
import type { Board } from '@/lib/gameAI';
import { getBoardSizeFromBoard, getWinLengthFromSize } from '@/lib/multiplayerStore';

interface ActiveGame {
  id: string;
  room_code: string;
  player_x_name: string;
  player_o_name: string | null;
  board: string[];
  current_turn: string;
  winner: string | null;
  status: string;
}

interface SpectatorScreenProps {
  onBack: () => void;
}

const SpectatorScreen: React.FC<SpectatorScreenProps> = ({ onBack }) => {
  const [mode, setMode] = useState<'list' | 'watching'>('list');
  const [activeGames, setActiveGames] = useState<ActiveGame[]>([]);
  const [selectedGame, setSelectedGame] = useState<ActiveGame | null>(null);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(true);

  // Fetch active games
  const fetchActiveGames = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('game_matches')
      .select('*')
      .eq('status', 'playing')
      .order('updated_at', { ascending: false })
      .limit(20);

    if (error) {
      console.error('Error fetching games:', error);
      setConnected(false);
    } else {
      setActiveGames((data || []) as ActiveGame[]);
      setConnected(true);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchActiveGames();
    
    // Refresh every 10 seconds
    const interval = setInterval(fetchActiveGames, 10000);
    return () => clearInterval(interval);
  }, []);

  // Subscribe to selected game
  useEffect(() => {
    if (!selectedGame) return;

    const channel = supabase
      .channel(`spectate-${selectedGame.room_code}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'game_matches',
          filter: `room_code=eq.${selectedGame.room_code}`
        },
        (payload) => {
          if (payload.new) {
            setSelectedGame(payload.new as ActiveGame);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedGame?.room_code]);

  const convertBoard = (board: string[]): Board => {
    return board.map(cell => {
      if (cell === 'X') return 'X';
      if (cell === 'O') return 'O';
      return null;
    }) as Board;
  };

  const getWinningLine = (board: string[]): number[] | null => {
    const size = getBoardSizeFromBoard(board);
    const winLength = getWinLengthFromSize(size);

    if (size === 3) {
      const lines = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6]
      ];
      for (const [a, b, c] of lines) {
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
          return [a, b, c];
        }
      }
      return null;
    }

    const combos = generateWinningCombinations(size, winLength);
    for (const combo of combos) {
      const first = board[combo[0]];
      if (first && first !== '' && combo.every(i => board[i] === first)) {
        return combo;
      }
    }
    return null;
  };

  const handleWatchGame = (game: ActiveGame) => {
    setSelectedGame(game);
    setMode('watching');
  };

  const handleBackToList = () => {
    setSelectedGame(null);
    setMode('list');
    fetchActiveGames();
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
          onClick={mode === 'watching' ? handleBackToList : onBack}
          className="p-3 rounded-xl bg-card/50 border border-border hover:bg-card/80 transition-colors"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </motion.button>

        <div className="flex items-center gap-2">
          <Eye className="w-5 h-5 text-primary" />
          <span className="font-orbitron font-bold text-foreground">
            {mode === 'watching' ? 'Watching' : 'Spectator Mode'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {connected ? (
            <Wifi className="w-5 h-5 text-green-400" />
          ) : (
            <WifiOff className="w-5 h-5 text-red-400" />
          )}
        </div>
      </div>

      {mode === 'list' && (
        <div className="flex-1 p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-orbitron font-bold text-foreground">
              Active Games ({activeGames.length})
            </h2>
            <motion.button
              onClick={fetchActiveGames}
              className="p-2 rounded-lg bg-primary/20 hover:bg-primary/30 transition-colors"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95, rotate: 180 }}
              disabled={loading}
            >
              <RefreshCw className={`w-5 h-5 text-primary ${loading ? 'animate-spin' : ''}`} />
            </motion.button>
          </div>

          {loading && activeGames.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
              >
                <RefreshCw className="w-12 h-12 text-primary" />
              </motion.div>
              <p className="text-muted-foreground mt-4">Loading active games...</p>
            </div>
          ) : activeGames.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Users className="w-16 h-16 text-muted-foreground mb-4" />
              <p className="text-xl font-semibold text-foreground mb-2">No Active Games</p>
              <p className="text-muted-foreground text-center">
                There are no live matches to spectate right now.
                <br />Check back later!
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {activeGames.map((game, index) => (
                <motion.div
                  key={game.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-card/80 backdrop-blur-xl border border-border rounded-2xl p-4 hover:border-primary/50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl text-primary" style={{ textShadow: '0 0 10px hsl(var(--primary))' }}>❌</span>
                        <span className="font-semibold text-foreground">{game.player_x_name}</span>
                      </div>
                      <span className="text-muted-foreground font-bold">VS</span>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground">{game.player_o_name || 'Waiting...'}</span>
                        <span className="text-2xl text-secondary" style={{ textShadow: '0 0 10px hsl(var(--secondary))' }}>⭕</span>
                      </div>
                    </div>
                    
                    <NeonButton
                      onClick={() => handleWatchGame(game)}
                      variant="secondary"
                      size="sm"
                      className="flex items-center gap-2"
                    >
                      <Eye className="w-4 h-4" />
                      Watch
                    </NeonButton>
                  </div>
                  
                  <div className="mt-3 flex items-center gap-4 text-sm text-muted-foreground">
                    <span>Room: {game.room_code}</span>
                    <span>•</span>
                    <span className={game.current_turn === 'X' ? 'text-primary' : 'text-secondary'}>
                      {game.current_turn}'s turn
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      {mode === 'watching' && selectedGame && (
        <div className="flex-1 flex flex-col">
          {/* Player Info */}
          <div className="flex justify-between items-center p-4">
            <motion.div
              className={`flex items-center gap-3 p-3 rounded-xl ${
                selectedGame.current_turn === 'X' ? 'bg-primary/20 border border-primary' : 'bg-card/50'
              }`}
              animate={{ scale: selectedGame.current_turn === 'X' ? 1.02 : 1 }}
            >
              <span className="text-2xl font-bold text-primary" style={{ textShadow: '0 0 10px hsl(var(--primary))' }}>
                ❌
              </span>
              <p className="text-sm font-bold text-foreground">{selectedGame.player_x_name}</p>
            </motion.div>

            <span className="text-muted-foreground font-bold">VS</span>

            <motion.div
              className={`flex items-center gap-3 p-3 rounded-xl ${
                selectedGame.current_turn === 'O' ? 'bg-secondary/20 border border-secondary' : 'bg-card/50'
              }`}
              animate={{ scale: selectedGame.current_turn === 'O' ? 1.02 : 1 }}
            >
              <p className="text-sm font-bold text-foreground">{selectedGame.player_o_name}</p>
              <span className="text-2xl font-bold text-secondary" style={{ textShadow: '0 0 10px hsl(var(--secondary))' }}>
                ⭕
              </span>
            </motion.div>
          </div>

          {/* Game Status */}
          <div className="text-center py-2">
            {selectedGame.winner ? (
              <motion.p
                className="text-xl font-bold"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
              >
                {selectedGame.winner === 'draw' ? (
                  <span className="text-accent">It's a Draw!</span>
                ) : (
                  <span className={selectedGame.winner === 'X' ? 'neon-text-cyan' : 'neon-text-pink'}>
                    {selectedGame.winner === 'X' ? selectedGame.player_x_name : selectedGame.player_o_name} Wins!
                  </span>
                )}
              </motion.p>
            ) : (
              <motion.p
                className="text-lg"
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                <span className={selectedGame.current_turn === 'X' ? 'text-primary' : 'text-secondary'}>
                  {selectedGame.current_turn === 'X' ? selectedGame.player_x_name : selectedGame.player_o_name}'s turn
                </span>
              </motion.p>
            )}
          </div>

          {/* Spectator Badge */}
          <div className="flex justify-center mb-4">
            <div className="flex items-center gap-2 px-4 py-2 bg-card/80 rounded-full border border-border">
              <Eye className="w-4 h-4 text-primary" />
              <span className="text-sm text-muted-foreground">Spectating</span>
            </div>
          </div>

          {/* Game Board */}
          <div className="flex-1 flex items-center justify-center p-6">
            <GameBoard
              board={convertBoard(selectedGame.board)}
              onCellClick={() => {}}
              disabled={true}
              winningLine={getWinningLine(selectedGame.board)}
              xColor="#00FFFF"
              oColor="#FF1493"
              theme="default"
              gridSize={getBoardSizeFromBoard(selectedGame.board)}
            />
          </div>

          {/* Controls */}
          <div className="flex justify-center gap-4 p-6">
            <NeonButton
              onClick={handleBackToList}
              variant="secondary"
              className="flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to List
            </NeonButton>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default SpectatorScreen;
