import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Home, Coins, AlertTriangle } from 'lucide-react';
import GameBoard from '../game/GameBoard';
import ResultPopup from '../game/ResultPopup';
import { 
  ChallengeMatch, 
  CHALLENGE_TIERS,
  subscribeToChallengeMatch,
  distributeChallengeWinnings,
  refundChallenge,
  startChallengeMatch,
  getChallengeMatchById
} from '@/lib/progressStore';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { soundSystem } from '@/lib/soundSystem';
import type { Player, Board } from '@/lib/gameAI';

interface ChallengeGameScreenProps {
  match: ChallengeMatch;
  isHost: boolean;
  onBack: () => void;
  onHome: () => void;
}

const ChallengeGameScreen: React.FC<ChallengeGameScreenProps> = ({ 
  match: initialMatch, 
  isHost, 
  onBack,
  onHome 
}) => {
  const [match, setMatch] = useState<ChallengeMatch>(initialMatch);
  const [board, setBoard] = useState<Board>(
    initialMatch.board.map(cell => (cell === '' ? null : cell as Player)) as Board
  );
  const [gameResult, setGameResult] = useState<'win' | 'loss' | 'draw' | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [isMyTurn, setIsMyTurn] = useState(false);
  const [coinsWon, setCoinsWon] = useState(0);
  const [winningLine, setWinningLine] = useState<number[] | null>(null);
  const refundRequestedRef = useRef(false);
  const moveInFlightRef = useRef(false);

  const playerSymbol: Player = isHost ? 'X' : 'O';
  const tier = CHALLENGE_TIERS.find(t => t.id === match.tier);

  // Check for winner and return winning line
  const checkWinnerWithLine = useCallback((board: Board): { winner: string | null; line: number[] | null } => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
      [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
      [0, 4, 8], [2, 4, 6] // diagonals
    ];

    for (const line of lines) {
      const [a, b, c] = line;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return { winner: board[a], line };
      }
    }

    if (board.every(cell => cell !== null)) {
      return { winner: 'draw', line: null };
    }

    return { winner: null, line: null };
  }, []);

  // Sync latest match & subscribe to updates
  useEffect(() => {
    const syncMatch = (updatedMatch: ChallengeMatch) => {
      setMatch(updatedMatch);
      const newBoard = updatedMatch.board.map(cell => (cell === '' ? null : cell as Player)) as Board;
      setBoard(newBoard);

      if (updatedMatch.status === 'ready' && updatedMatch.player_x_paid && updatedMatch.player_o_paid) {
        startChallengeMatch(updatedMatch.id);
      }

      if (updatedMatch.status === 'completed' && updatedMatch.winner) {
        const { line } = checkWinnerWithLine(newBoard);
        setWinningLine(line);
        
        const won = (updatedMatch.winner === 'X' && isHost) || 
                    (updatedMatch.winner === 'O' && !isHost);
        const isDraw = updatedMatch.winner === 'draw';
        
        setGameResult(isDraw ? 'draw' : (won ? 'win' : 'loss'));
        setCoinsWon(won ? updatedMatch.prize : 0);
        setShowResult(true);
        
        if (won) {
          soundSystem.playWin();
        } else if (isDraw) {
          soundSystem.playDraw();
          if (!refundRequestedRef.current) {
            refundRequestedRef.current = true;
            refundChallenge(updatedMatch.id);
          }
        } else {
          soundSystem.playLose();
        }
      }
    };

    getChallengeMatchById(match.id).then((latest) => {
      if (latest) syncMatch(latest);
    });

    const channel = subscribeToChallengeMatch(match.id, syncMatch);

    return () => {
      supabase.removeChannel(channel);
    };
  }, [match.id, isHost, checkWinnerWithLine]);

  // Check if it's my turn
  useEffect(() => {
    const myTurn = match.current_turn === playerSymbol;
    setIsMyTurn(myTurn && match.status === 'playing');
  }, [match.current_turn, match.status, playerSymbol]);

  // Handle cell click
  const handleCellClick = async (index: number) => {
    if (!isMyTurn || board[index] || match.status !== 'playing' || moveInFlightRef.current) return;
    moveInFlightRef.current = true;

    try {
      soundSystem.playMove();

      const newBoard = [...board] as Board;
      newBoard[index] = playerSymbol;
      
      const boardStrings = newBoard.map(cell => cell || '');
      const { winner, line } = checkWinnerWithLine(newBoard);
      const nextTurn = playerSymbol === 'X' ? 'O' : 'X';

      if (line) {
        setWinningLine(line);
      }

      // Update match in database with turn/status guard
      const updateData: Record<string, unknown> = {
        board: boardStrings,
        current_turn: nextTurn,
      };

      if (winner) {
        updateData.status = 'completed';
        updateData.winner = winner;
      }

      const { data: updatedRows, error } = await supabase
        .from('challenge_matches')
        .update(updateData)
        .eq('id', match.id)
        .eq('status', 'playing')
        .eq('current_turn', playerSymbol)
        .select('id');

      if (error || !updatedRows || updatedRows.length === 0) {
        return;
      }

      // Distribute winnings after match status/winner is saved
      if (winner === playerSymbol) {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await distributeChallengeWinnings(
            match.id, 
            user.id, 
            isHost ? match.player_x_name : match.player_o_name || ''
          );
        }
      }

      setBoard(newBoard);
    } finally {
      moveInFlightRef.current = false;
    }
  };

  // Handle disconnect/refund
  const handleLeave = async () => {
    if ((match.status === 'waiting' || match.status === 'ready') && !refundRequestedRef.current) {
      refundRequestedRef.current = true;
      const refunded = await refundChallenge(match.id);
      if (refunded) {
        toast.success('Entry fee refunded');
      }
    }
    onBack();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen flex flex-col p-4"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <motion.button
          onClick={handleLeave}
          className="p-3 rounded-xl bg-card/50 border border-border hover:bg-card/80 transition-colors"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <ArrowLeft className="w-6 h-6 text-foreground" />
        </motion.button>

        <div 
          className="glass-card px-4 py-2 rounded-full flex items-center gap-2"
          style={{ borderColor: tier?.color, borderWidth: 2 }}
        >
          <span className="text-xl">{tier?.icon}</span>
          <span className="font-orbitron font-bold" style={{ color: tier?.color }}>
            {tier?.name}
          </span>
        </div>

        <motion.button
          onClick={onHome}
          className="p-3 rounded-xl bg-card/50 border border-border hover:bg-card/80 transition-colors"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Home className="w-6 h-6 text-foreground" />
        </motion.button>
      </div>

      {/* Prize Pool */}
      <motion.div
        className="glass-card p-4 rounded-2xl mb-4 text-center"
        style={{ boxShadow: `0 0 30px ${tier?.glowColor}` }}
      >
        <p className="text-sm text-muted-foreground mb-1">Prize Pool</p>
        <div className="flex items-center justify-center gap-2">
          <Coins className="w-6 h-6 text-yellow-400" />
          <span className="font-orbitron text-3xl font-black text-yellow-400">
            {match.prize}
          </span>
        </div>
      </motion.div>

      {/* Players */}
      <div className="flex justify-between items-center mb-4 px-4">
        <div className={`text-center ${match.current_turn === 'X' ? 'opacity-100' : 'opacity-50'}`}>
          <div 
            className="w-12 h-12 mx-auto rounded-full flex items-center justify-center text-2xl font-bold mb-1"
            style={{ 
              background: 'linear-gradient(135deg, hsl(var(--primary) / 0.4), hsl(var(--primary) / 0.2))',
              color: 'hsl(var(--primary))',
              boxShadow: match.current_turn === 'X' ? '0 0 20px hsl(var(--primary))' : 'none'
            }}
          >
            X
          </div>
          <p className="text-sm font-orbitron truncate max-w-20">
            {match.player_x_name}
          </p>
          {isHost && <span className="text-xs text-primary">(You)</span>}
        </div>

        <div className="text-center">
          <span className="text-2xl font-orbitron text-muted-foreground">VS</span>
        </div>

        <div className={`text-center ${match.current_turn === 'O' ? 'opacity-100' : 'opacity-50'}`}>
          <div 
            className="w-12 h-12 mx-auto rounded-full flex items-center justify-center text-2xl font-bold mb-1"
            style={{ 
              background: 'linear-gradient(135deg, hsl(var(--secondary) / 0.4), hsl(var(--secondary) / 0.2))',
              color: 'hsl(var(--secondary))',
              boxShadow: match.current_turn === 'O' ? '0 0 20px hsl(var(--secondary))' : 'none'
            }}
          >
            O
          </div>
          <p className="text-sm font-orbitron truncate max-w-20">
            {match.player_o_name || 'Waiting...'}
          </p>
          {!isHost && match.player_o_name && <span className="text-xs text-secondary">(You)</span>}
        </div>
      </div>

      {/* Game Status */}
      {match.status === 'waiting' && (
        <motion.div
          className="glass-card p-4 rounded-xl mb-4 text-center"
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          <AlertTriangle className="w-6 h-6 text-yellow-400 mx-auto mb-2" />
          <p className="text-muted-foreground">Waiting for opponent to join...</p>
        </motion.div>
      )}

      {match.status === 'ready' && (
        <motion.div
          className="glass-card p-4 rounded-xl mb-4 text-center"
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          <p className="text-muted-foreground">Waiting for both players to pay entry fee...</p>
        </motion.div>
      )}

      {/* Turn Indicator */}
      {match.status === 'playing' && (
        <motion.div
          className={`glass-card p-3 rounded-xl mb-4 text-center ${isMyTurn ? 'neon-border-cyan' : ''}`}
          animate={isMyTurn ? { scale: [1, 1.02, 1] } : {}}
          transition={{ duration: 1, repeat: Infinity }}
        >
          <p className="font-orbitron">
            {isMyTurn ? (
              <span className="neon-text-cyan">Your Turn!</span>
            ) : (
              <span className="text-muted-foreground">Opponent's Turn...</span>
            )}
          </p>
        </motion.div>
      )}

      {/* Game Board */}
      <div className="flex-1 flex items-center justify-center">
        <GameBoard
          board={board}
          onCellClick={handleCellClick}
          winningLine={winningLine}
          disabled={!isMyTurn || match.status !== 'playing'}
          xColor="hsl(var(--primary))"
          oColor="hsl(var(--secondary))"
          theme="default"
        />
      </div>

      {/* Result Popup */}
      <AnimatePresence>
        {showResult && gameResult && (
          <ResultPopup
            result={gameResult}
            opponent="online"
            onNewGame={onBack}
            onHome={onHome}
            coinsWon={coinsWon}
            isChallengeMatch
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default ChallengeGameScreen;
