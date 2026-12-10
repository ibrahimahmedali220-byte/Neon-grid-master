import React, { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, RotateCcw, RefreshCw, Home, Trophy } from 'lucide-react';
import GameBoard from '../game/GameBoard';
import ResultPopup from '../game/ResultPopup';
import { 
  checkWinner, isBoardFull, getAIMove, 
  checkWinnerNxN, isBoardFullNxN, getAIMoveNxN, getWinLength, createEmptyBoard,
  type Board, type Player, type Difficulty 
} from '@/lib/gameAI';
import { soundSystem } from '@/lib/soundSystem';
import type { GameMode } from './ModeSelectScreen';
import type { BoardSize } from './BoardSizeScreen';
import type { SessionWins } from '@/lib/gameStore';

interface GameScreenProps {
  mode: GameMode;
  difficulty?: Difficulty;
  boardSize?: BoardSize;
  xColor: string;
  oColor: string;
  theme: string;
  sessionWins: SessionWins;
  onGameEnd: (result: 'win' | 'loss' | 'draw') => void;
  onBack: () => void;
  onHome: () => void;
  onResetSession: () => void;
}

interface Move {
  board: Board;
  player: Player;
}

const GameScreen: React.FC<GameScreenProps> = ({
  mode,
  difficulty = 'medium',
  boardSize = 3,
  xColor,
  oColor,
  theme,
  sessionWins,
  onGameEnd,
  onBack,
  onHome,
  onResetSession,
}) => {
  const size = boardSize;
  const winLength = getWinLength(size);
  const totalCells = size * size;

  const [board, setBoard] = useState<Board>(createEmptyBoard(size));
  const [currentPlayer, setCurrentPlayer] = useState<'X' | 'O'>('X');
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState<Player>(null);
  const [winningLine, setWinningLine] = useState<number[] | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [moveHistory, setMoveHistory] = useState<Move[]>([]);
  const [isAIThinking, setIsAIThinking] = useState(false);
  
  const isComputerTurn = mode === 'computer' && currentPlayer === 'O' && !gameOver;

  const doCheckWinner = useCallback((b: Board) => {
    if (size === 3) return checkWinner(b);
    return checkWinnerNxN(b, size, winLength);
  }, [size, winLength]);

  const doIsBoardFull = useCallback((b: Board) => {
    if (size === 3) return isBoardFull(b);
    return isBoardFullNxN(b);
  }, [size]);
  
  const resetGame = useCallback(() => {
    setBoard(createEmptyBoard(size));
    setCurrentPlayer('X');
    setGameOver(false);
    setWinner(null);
    setWinningLine(null);
    setShowResult(false);
    setMoveHistory([]);
    setIsAIThinking(false);
  }, [size]);
  
  const handleCellClick = useCallback((index: number) => {
    if (board[index] || gameOver || isAIThinking) return;
    if (mode === 'computer' && currentPlayer === 'O') return;
    
    soundSystem.playMove();
    
    const newBoard = [...board];
    newBoard[index] = currentPlayer;
    
    setMoveHistory(prev => [...prev, { board: [...board], player: currentPlayer }]);
    setBoard(newBoard);
    
    const result = doCheckWinner(newBoard);
    if (result.winner) {
      setWinner(result.winner);
      setWinningLine(result.line);
      setGameOver(true);
      return;
    }
    
    if (doIsBoardFull(newBoard)) {
      setGameOver(true);
      return;
    }
    
    setCurrentPlayer(currentPlayer === 'X' ? 'O' : 'X');
  }, [board, currentPlayer, gameOver, isAIThinking, mode, doCheckWinner, doIsBoardFull]);
  
  // AI Move
  useEffect(() => {
    if (isComputerTurn && !gameOver) {
      setIsAIThinking(true);
      const timeout = setTimeout(() => {
        let aiMove: number;
        if (size === 3) {
          aiMove = getAIMove(board, difficulty);
        } else {
          aiMove = getAIMoveNxN(board, size, winLength, difficulty);
        }
        
        if (aiMove !== -1) {
          soundSystem.playMove();
          
          const newBoard = [...board];
          newBoard[aiMove] = 'O';
          
          setMoveHistory(prev => [...prev, { board: [...board], player: 'O' }]);
          setBoard(newBoard);
          
          const result = doCheckWinner(newBoard);
          if (result.winner) {
            setWinner(result.winner);
            setWinningLine(result.line);
            setGameOver(true);
          } else if (doIsBoardFull(newBoard)) {
            setGameOver(true);
          } else {
            setCurrentPlayer('X');
          }
        }
        setIsAIThinking(false);
      }, 500 + Math.random() * 500);
      
      return () => clearTimeout(timeout);
    }
  }, [isComputerTurn, board, difficulty, gameOver, size, winLength, doCheckWinner, doIsBoardFull]);
  
  // Show result popup and play sound
  useEffect(() => {
    if (gameOver) {
      const timeout = setTimeout(() => {
        setShowResult(true);
        
        let result: 'win' | 'loss' | 'draw';
        if (!winner) {
          result = 'draw';
          soundSystem.playDraw();
        } else if (mode === 'computer') {
          result = winner === 'X' ? 'win' : 'loss';
          if (result === 'win') soundSystem.playWin();
          else soundSystem.playLose();
        } else {
          result = winner === 'X' ? 'win' : 'loss';
          soundSystem.playWin();
        }
        
        onGameEnd(result);
      }, 1000);
      
      return () => clearTimeout(timeout);
    }
  }, [gameOver, winner, mode, onGameEnd]);
  
  const handleUndo = () => {
    if (moveHistory.length === 0) return;
    soundSystem.playClick();
    
    const undoCount = mode === 'computer' && moveHistory.length >= 2 ? 2 : 1;
    const newHistory = moveHistory.slice(0, -undoCount);
    
    if (newHistory.length > 0) {
      const lastMove = newHistory[newHistory.length - 1];
      setBoard(lastMove.board);
    } else {
      setBoard(createEmptyBoard(size));
    }
    
    setMoveHistory(newHistory);
    setCurrentPlayer('X');
    setGameOver(false);
    setWinner(null);
    setWinningLine(null);
  };

  const handleBack = () => { soundSystem.playClick(); onBack(); };
  const handleHome = () => { soundSystem.playClick(); onHome(); };
  const handleResetGame = () => { soundSystem.playClick(); resetGame(); };
  
  const getPlayerLabel = () => {
    if (mode === 'computer') return currentPlayer === 'X' ? 'Your Turn' : 'Computer Thinking...';
    return `Player ${currentPlayer}'s Turn`;
  };
  
  const getResult = (): 'win' | 'loss' | 'draw' => {
    if (!winner) return 'draw';
    if (mode === 'computer') return winner === 'X' ? 'win' : 'loss';
    return winner === 'X' ? 'win' : 'loss';
  };

  const sizeLabel = `${size}×${size}`;
  
  return (
    <div className="min-h-screen flex flex-col grid-lines">
      {/* Header */}
      <div className="flex items-center justify-between p-4">
        <button onClick={handleBack} className="glass-card p-3 rounded-xl hover:scale-110 transition-transform duration-200 neon-border-cyan">
          <ArrowLeft className="w-6 h-6 text-primary" />
        </button>
        
        <div className="flex items-center gap-4">
          <div className="glass-card px-3 py-2 rounded-xl flex items-center gap-2">
            <Trophy className="w-4 h-4 text-primary" />
            <span className="font-orbitron text-sm">
              <span className="text-primary">{sessionWins.player}</span>
              <span className="text-muted-foreground mx-1">-</span>
              <span className="text-secondary">{sessionWins.opponent}</span>
            </span>
          </div>
          <div className="glass-card px-4 py-2 rounded-xl">
            <span className="font-orbitron text-sm text-muted-foreground uppercase">
              {mode === 'computer' ? `VS AI (${difficulty}) ${sizeLabel}` : mode === 'friend' ? `VS Friend ${sizeLabel}` : 'Online'}
            </span>
          </div>
        </div>
        
        <button onClick={handleHome} className="glass-card p-3 rounded-xl hover:scale-110 transition-transform duration-200 neon-border-pink">
          <Home className="w-6 h-6 text-secondary" />
        </button>
      </div>
      
      {/* Game Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-8">
        <div className="mb-6 text-center">
          <p className="font-orbitron text-xl sm:text-2xl font-bold">
            <span className="neon-pulse" style={{ color: currentPlayer === 'X' ? xColor : oColor, textShadow: `0 0 20px ${currentPlayer === 'X' ? xColor : oColor}` }}>
              {getPlayerLabel()}
            </span>
          </p>
        </div>
        
        <div className={`w-full scale-in ${size === 3 ? 'max-w-[400px]' : size === 4 ? 'max-w-[450px]' : 'max-w-[500px]'}`}>
          <GameBoard
            board={board}
            onCellClick={handleCellClick}
            winningLine={winningLine}
            xColor={xColor}
            oColor={oColor}
            theme={theme}
            disabled={gameOver || isAIThinking}
            gridSize={size}
          />
        </div>
        
        <div className="flex items-center gap-4 mt-8">
          <button onClick={handleUndo} disabled={moveHistory.length === 0 || gameOver}
            className="glass-card p-3 rounded-xl hover:scale-110 transition-transform duration-200 disabled:opacity-50 disabled:cursor-not-allowed neon-border-cyan" title="Undo">
            <RotateCcw className="w-6 h-6 text-primary" />
          </button>
          <button onClick={handleResetGame} className="glass-card p-3 rounded-xl hover:scale-110 transition-transform duration-200 neon-border-cyan" title="New Game">
            <RefreshCw className="w-6 h-6 text-primary" />
          </button>
          <button onClick={() => { soundSystem.playClick(); onResetSession(); }}
            className="glass-card px-3 py-2 rounded-xl hover:scale-105 transition-transform duration-200 text-xs font-orbitron text-muted-foreground neon-border-pink" title="Reset Score">
            Reset Score
          </button>
        </div>
      </div>
      
      {showResult && (
        <ResultPopup result={getResult()} opponent={mode} winner={winner ?? undefined} onNewGame={resetGame} onHome={onHome} />
      )}
    </div>
  );
};

export default GameScreen;
