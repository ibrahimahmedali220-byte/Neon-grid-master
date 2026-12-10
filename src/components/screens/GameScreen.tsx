import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ArrowLeft, RotateCcw, RefreshCw, Home, Trophy, Zap } from 'lucide-react';
import GameBoard from '../game/GameBoard';
import ResultPopup from '../game/ResultPopup';
import { 
  checkWinner, isBoardFull, getAIMove, 
  checkWinnerNxN, isBoardFullNxN, getAIMoveNxN, getWinLength, createEmptyBoard,
  applyInfinityMove, getInfinityAIMove,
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
  player: 'X' | 'O';
  xQueue: number[];
  oQueue: number[];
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
  const isInfinity = mode === 'infinity';
  const size = isInfinity ? 3 : boardSize;
  const winLength = getWinLength(size);

  const [board, setBoard] = useState<Board>(createEmptyBoard(size));
  const [currentPlayer, setCurrentPlayer] = useState<'X' | 'O'>('X');
  const [xQueue, setXQueue] = useState<number[]>([]);
  const [oQueue, setOQueue] = useState<number[]>([]);
  const [infinityOpponent, setInfinityOpponent] = useState<'ai' | 'friend'>('ai');
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState<Player>(null);
  const [winningLine, setWinningLine] = useState<number[] | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [moveHistory, setMoveHistory] = useState<Move[]>([]);
  const [isAIThinking, setIsAIThinking] = useState(false);
  const resultReportedRef = useRef(false);
  
  const playingVsAI = mode === 'computer' || (isInfinity && infinityOpponent === 'ai');
  const isComputerTurn = playingVsAI && currentPlayer === 'O' && !gameOver;

  const fadingIndex =
    isInfinity && !gameOver
      ? currentPlayer === 'X'
        ? xQueue.length >= 3
          ? xQueue[0]
          : null
        : oQueue.length >= 3
          ? oQueue[0]
          : null
      : null;

  const doCheckWinner = useCallback((b: Board) => {
    if (size === 3) return checkWinner(b);
    return checkWinnerNxN(b, size, winLength);
  }, [size, winLength]);

  const doIsBoardFull = useCallback((b: Board) => {
    if (isInfinity) return false;
    if (size === 3) return isBoardFull(b);
    return isBoardFullNxN(b);
  }, [size, isInfinity]);
  
  const resetGame = useCallback(() => {
    resultReportedRef.current = false;
    setBoard(createEmptyBoard(size));
    setCurrentPlayer('X');
    setXQueue([]);
    setOQueue([]);
    setGameOver(false);
    setWinner(null);
    setWinningLine(null);
    setShowResult(false);
    setMoveHistory([]);
    setIsAIThinking(false);
  }, [size]);
  
  const handleCellClick = useCallback((index: number) => {
    if (board[index] || gameOver || isAIThinking) return;
    if (playingVsAI && currentPlayer === 'O') return;
    
    soundSystem.playMove();
    
    setMoveHistory(prev => [
      ...prev.slice(-39),
      { board: [...board], player: currentPlayer, xQueue: [...xQueue], oQueue: [...oQueue] }
    ]);

    let newBoard: Board;
    if (isInfinity) {
      const next = applyInfinityMove(board, xQueue, oQueue, index, currentPlayer);
      newBoard = next.board;
      setXQueue(next.xQueue);
      setOQueue(next.oQueue);
    } else {
      newBoard = [...board];
      newBoard[index] = currentPlayer;
    }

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
  }, [board, currentPlayer, xQueue, oQueue, gameOver, isAIThinking, playingVsAI, isInfinity, doCheckWinner, doIsBoardFull]);
  
  // AI Move
  useEffect(() => {
    if (isComputerTurn && !gameOver) {
      setIsAIThinking(true);
      const timeout = setTimeout(() => {
        let aiMove = -1;
        try {
          if (isInfinity) {
            aiMove = getInfinityAIMove(board, xQueue, oQueue, difficulty);
          } else if (size === 3) {
            aiMove = getAIMove(board, difficulty);
          } else {
            aiMove = getAIMoveNxN(board, size, winLength, difficulty);
          }
        } catch {
          aiMove = board.findIndex(cell => cell === null);
        }
        
        if (aiMove !== -1 && board[aiMove] === null) {
          soundSystem.playMove();
          setMoveHistory(prev => [
            ...prev.slice(-39),
            { board: [...board], player: 'O', xQueue: [...xQueue], oQueue: [...oQueue] }
          ]);

          let newBoard: Board;
          if (isInfinity) {
            const next = applyInfinityMove(board, xQueue, oQueue, aiMove, 'O');
            newBoard = next.board;
            setXQueue(next.xQueue);
            setOQueue(next.oQueue);
          } else {
            newBoard = [...board];
            newBoard[aiMove] = 'O';
          }
          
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
      }, 450 + Math.random() * 400);
      
      return () => clearTimeout(timeout);
    }
  }, [isComputerTurn, board, xQueue, oQueue, difficulty, gameOver, size, winLength, isInfinity, doCheckWinner, doIsBoardFull]);
  
  // Show result popup and play sound (guarded against duplicate reports)
  useEffect(() => {
    if (gameOver && !resultReportedRef.current) {
      const timeout = setTimeout(() => {
        if (resultReportedRef.current) return;
        resultReportedRef.current = true;
        setShowResult(true);
        
        let result: 'win' | 'loss' | 'draw';
        if (!winner) {
          result = 'draw';
          soundSystem.playDraw();
        } else if (playingVsAI) {
          result = winner === 'X' ? 'win' : 'loss';
          if (result === 'win') soundSystem.playWin();
          else soundSystem.playLose();
        } else {
          result = winner === 'X' ? 'win' : 'loss';
          soundSystem.playWin();
        }
        
        onGameEnd(result);
      }, 900);
      
      return () => clearTimeout(timeout);
    }
  }, [gameOver, winner, playingVsAI, onGameEnd]);
  
  const handleUndo = () => {
    if (moveHistory.length === 0 || isAIThinking) return;
    soundSystem.playClick();
    
    const undoCount = playingVsAI && moveHistory.length >= 2 ? 2 : 1;
    const restoredMove = moveHistory[moveHistory.length - undoCount];
    const newHistory = moveHistory.slice(0, -undoCount);
    
    setBoard(restoredMove.board);
    setXQueue(restoredMove.xQueue);
    setOQueue(restoredMove.oQueue);
    setCurrentPlayer(restoredMove.player);
    setMoveHistory(newHistory);
    setGameOver(false);
    setWinner(null);
    setWinningLine(null);
  };

  const handleToggleInfinityOpponent = () => {
    soundSystem.playClick();
    setInfinityOpponent(prev => (prev === 'ai' ? 'friend' : 'ai'));
    resetGame();
  };

  const handleBack = () => { soundSystem.playClick(); onBack(); };
  const handleHome = () => { soundSystem.playClick(); onHome(); };
  const handleResetGame = () => { soundSystem.playClick(); resetGame(); };
  
  const getPlayerLabel = () => {
    if (playingVsAI) return currentPlayer === 'X' ? 'Your Turn' : 'Computer Thinking...';
    return `Player ${currentPlayer}'s Turn`;
  };
  
  const getResult = (): 'win' | 'loss' | 'draw' => {
    if (!winner) return 'draw';
    return winner === 'X' ? 'win' : 'loss';
  };

  const sizeLabel = `${size}×${size}`;
  const modeLabel = isInfinity
    ? `⚡ Infinity (${infinityOpponent === 'ai' ? difficulty : '2P'})`
    : mode === 'computer'
      ? `VS AI (${difficulty}) ${sizeLabel}`
      : mode === 'friend'
        ? `VS Friend ${sizeLabel}`
        : 'Online';
  
  return (
    <div className="min-h-screen flex flex-col grid-lines">
      {/* Header */}
      <div className="flex items-center justify-between p-4">
        <button onClick={handleBack} className="glass-card p-3 rounded-xl hover:scale-110 transition-transform duration-200 neon-border-cyan">
          <ArrowLeft className="w-6 h-6 text-primary" />
        </button>
        
        <div className="flex items-center gap-3">
          <div className="glass-card px-3 py-2 rounded-xl flex items-center gap-2">
            <Trophy className="w-4 h-4 text-primary" />
            <span className="font-orbitron text-sm">
              <span className="text-primary">{sessionWins.player}</span>
              <span className="text-muted-foreground mx-1">-</span>
              <span className="text-secondary">{sessionWins.opponent}</span>
            </span>
          </div>
          <div className="glass-card px-4 py-2 rounded-xl">
            <span className="font-orbitron text-xs sm:text-sm text-muted-foreground uppercase">
              {modeLabel}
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
          {isInfinity && (
            <p className="text-xs text-muted-foreground mt-1 flex items-center justify-center gap-1">
              <Zap className="w-3.5 h-3.5 text-primary" />
              Max 3 marks each — dashed mark vanishes next!
            </p>
          )}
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
            fadingIndex={fadingIndex}
          />
        </div>
        
        <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
          <button onClick={handleUndo} disabled={moveHistory.length === 0 || gameOver || isAIThinking}
            className="glass-card p-3 rounded-xl hover:scale-110 transition-transform duration-200 disabled:opacity-50 disabled:cursor-not-allowed neon-border-cyan" title="Undo">
            <RotateCcw className="w-6 h-6 text-primary" />
          </button>
          <button onClick={handleResetGame} className="glass-card p-3 rounded-xl hover:scale-110 transition-transform duration-200 neon-border-cyan" title="New Game">
            <RefreshCw className="w-6 h-6 text-primary" />
          </button>
          {isInfinity && (
            <button onClick={handleToggleInfinityOpponent}
              className="glass-card px-3 py-2 rounded-xl hover:scale-105 transition-transform duration-200 text-xs font-orbitron text-primary neon-border-cyan" title="Switch Opponent">
              {infinityOpponent === 'ai' ? 'Switch to 2P' : 'Switch to AI'}
            </button>
          )}
          <button onClick={() => { soundSystem.playClick(); onResetSession(); }}
            className="glass-card px-3 py-2 rounded-xl hover:scale-105 transition-transform duration-200 text-xs font-orbitron text-muted-foreground neon-border-pink" title="Reset Score">
            Reset Score
          </button>
        </div>
      </div>
      
      {showResult && (
        <ResultPopup
          result={getResult()}
          opponent={playingVsAI ? 'computer' : 'friend'}
          modeLabel={modeLabel}
          winner={winner ?? undefined}
          onNewGame={resetGame}
          onHome={onHome}
        />
      )}
    </div>
  );
};

export default GameScreen;
