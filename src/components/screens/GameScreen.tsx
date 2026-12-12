import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ArrowLeft, Undo2, RotateCw, Home, Trophy, Zap, Bot, Users } from 'lucide-react';
import GameBoard from '../game/GameBoard';
import ResultPopup from '../game/ResultPopup';
import {
  checkWinner,
  isBoardFull,
  getAIMove,
  checkWinnerNxN,
  isBoardFullNxN,
  getAIMoveNxN,
  getWinLength,
  createEmptyBoard,
  applyInfinityMove,
  getInfinityAIMove,
  type Board,
  type Player,
  type Difficulty,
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

  const doCheckWinner = useCallback(
    (b: Board) => {
      if (size === 3) return checkWinner(b);
      return checkWinnerNxN(b, size, winLength);
    },
    [size, winLength]
  );

  const doIsBoardFull = useCallback(
    (b: Board) => {
      if (isInfinity) return false;
      if (size === 3) return isBoardFull(b);
      return isBoardFullNxN(b);
    },
    [size, isInfinity]
  );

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

  const handleCellClick = useCallback(
    (index: number) => {
      if (board[index] || gameOver || isAIThinking) return;
      if (playingVsAI && currentPlayer === 'O') return;

      soundSystem.playMove();

      setMoveHistory((prev) => [
        ...prev.slice(-39),
        { board: [...board], player: currentPlayer, xQueue: [...xQueue], oQueue: [...oQueue] },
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
    },
    [
      board,
      currentPlayer,
      xQueue,
      oQueue,
      gameOver,
      isAIThinking,
      playingVsAI,
      isInfinity,
      doCheckWinner,
      doIsBoardFull,
    ]
  );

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
          aiMove = board.findIndex((cell) => cell === null);
        }

        if (aiMove !== -1 && board[aiMove] === null) {
          soundSystem.playMove();
          setMoveHistory((prev) => [
            ...prev.slice(-39),
            { board: [...board], player: 'O', xQueue: [...xQueue], oQueue: [...oQueue] },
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
  }, [
    isComputerTurn,
    board,
    xQueue,
    oQueue,
    difficulty,
    gameOver,
    size,
    winLength,
    isInfinity,
    doCheckWinner,
    doIsBoardFull,
  ]);

  // Show result popup and play sound (guarded against duplicate reports)
  useEffect(() => {
    if (gameOver && !resultReportedRef.current) {
      let reportTimeout: ReturnType<typeof setTimeout> | null = null;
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

        // Defer storage/cloud sync slightly so the popup entrance stays 60fps on mobile
        reportTimeout = setTimeout(() => {
          onGameEnd(result);
        }, 120);
      }, 500);

      return () => {
        clearTimeout(timeout);
        if (reportTimeout) clearTimeout(reportTimeout);
      };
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
    setInfinityOpponent((prev) => (prev === 'ai' ? 'friend' : 'ai'));
    resetGame();
  };

  const handleBack = () => {
    soundSystem.playClick();
    onBack();
  };
  const handleHome = () => {
    soundSystem.playClick();
    onHome();
  };
  const handleResetGame = () => {
    soundSystem.playClick();
    resetGame();
  };

  const getTurnStatusLabel = () => {
    if (gameOver) {
      if (!winner) return 'DRAW MATCH';
      if (playingVsAI) return winner === 'X' ? 'YOU WIN!' : 'BOT WINS!';
      return `PLAYER ${winner} WINS!`;
    }
    if (playingVsAI) return currentPlayer === 'X' ? 'YOUR TURN' : "BOT'S TURN";
    return currentPlayer === 'X' ? "PLAYER X'S TURN" : "PLAYER O'S TURN";
  };

  const getResult = (): 'win' | 'loss' | 'draw' => {
    if (!winner) return 'draw';
    return winner === 'X' ? 'win' : 'loss';
  };

  const sizeLabel = `${size}x${size}`;
  const modeLabel = isInfinity
    ? `Infinity (${infinityOpponent === 'ai' ? difficulty : '2P'})`
    : mode === 'computer'
      ? `VS AI (${difficulty}) ${sizeLabel}`
      : mode === 'friend'
        ? `VS Friend ${sizeLabel}`
        : 'Online';

  const isPlayerActive = !gameOver && currentPlayer === 'X';
  const isOpponentActive = !gameOver && currentPlayer === 'O';
  const turnTextColor = gameOver
    ? winner === 'O'
      ? oColor
      : xColor
    : currentPlayer === 'X'
      ? xColor
      : oColor;

  return (
    <div className="min-h-[100dvh] sm:min-h-screen flex flex-col justify-between home-vexlyra-bg overflow-x-hidden select-none">
      {/* 1. Top Navigation & Status Bar */}
      <header className="relative z-20 flex items-center justify-between px-3 sm:px-5 pt-3 sm:pt-4 pb-1 gap-1.5 max-w-xl w-full mx-auto">
        {/* Left: Circular Glowing Cyan Back Button */}
        <button
          type="button"
          onClick={handleBack}
          aria-label="Go back"
          className="w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center bg-[#0a1428]/88 border-[1.5px] border-cyan-400/95 text-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.48),inset_0_0_10px_rgba(34,211,238,0.2)] transition-transform duration-150 hover:scale-105 active:scale-95 flex-shrink-0"
        >
          <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6 drop-shadow-[0_0_6px_rgba(34,211,238,0.85)]" />
        </button>

        {/* Center: Score Pill + Mode/Difficulty Pill */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-2.5 min-w-0 flex-1 px-1">
          {/* Score Counter Pill (Amber-to-Pink Gradient Border) */}
          <div
            className="p-[1.5px] rounded-full shadow-[0_0_14px_rgba(236,72,153,0.38)] flex-shrink-0"
            style={{
              background: 'linear-gradient(90deg, #fbbf24 0%, #f472b6 55%, #ec4899 100%)',
            }}
          >
            <div className="h-9 sm:h-10 px-2.5 sm:px-3.5 rounded-full bg-[#130f22]/92 flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.85)] flex-shrink-0" />
              <span className="font-orbitron font-bold text-xs sm:text-sm tabular-nums leading-none whitespace-nowrap">
                <span className="text-amber-200">{sessionWins.player}</span>
                <span className="text-slate-400 mx-1">-</span>
                <span className="text-pink-300">{sessionWins.opponent}</span>
              </span>
            </div>
          </div>

          {/* Mode / Difficulty Badge Pill (Cyan Neon Border) */}
          <div className="h-9 sm:h-10 px-2.5 sm:px-3.5 rounded-full bg-[#09182c]/90 border-[1.5px] border-cyan-400/90 shadow-[0_0_14px_rgba(34,211,238,0.4),inset_0_0_10px_rgba(34,211,238,0.18)] flex items-center gap-1.5 min-w-0">
            {isInfinity ? (
              <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 flex-shrink-0 drop-shadow-[0_0_6px_rgba(251,191,36,0.85)]" />
            ) : playingVsAI ? (
              <Bot className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-300 flex-shrink-0 drop-shadow-[0_0_6px_rgba(34,211,238,0.85)]" />
            ) : (
              <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-300 flex-shrink-0 drop-shadow-[0_0_6px_rgba(34,211,238,0.85)]" />
            )}
            <span className="font-orbitron font-bold text-[10px] sm:text-xs text-cyan-50 uppercase tracking-wide truncate leading-none">
              {modeLabel}
            </span>
          </div>
        </div>

        {/* Right: Circular Glowing Neon Pink Home Button */}
        <button
          type="button"
          onClick={handleHome}
          aria-label="Go home"
          className="w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center bg-[#1b0c22]/88 border-[1.5px] border-pink-400/95 text-pink-300 shadow-[0_0_16px_rgba(236,72,153,0.48),inset_0_0_10px_rgba(236,72,153,0.2)] transition-transform duration-150 hover:scale-105 active:scale-95 flex-shrink-0"
        >
          <Home className="w-5 h-5 sm:w-6 sm:h-6 drop-shadow-[0_0_6px_rgba(244,114,182,0.85)]" />
        </button>
      </header>

      {/* Main Centered Gameplay Stage */}
      <main className="flex-1 flex flex-col items-center justify-evenly px-3 sm:px-5 py-1.5 sm:py-3 max-w-[460px] w-full mx-auto gap-2 sm:gap-3">
        {/* 2. Futuristic Versus & Turn Indicator HUD Banner */}
        <section className="relative w-full pt-2 sm:pt-3">
          {/* Outer Gradient Neon Border Wrapper */}
          <div
            className="relative rounded-2xl p-[1.5px] shadow-[0_0_24px_rgba(34,211,238,0.22),0_0_24px_rgba(236,72,153,0.22)]"
            style={{
              background:
                'linear-gradient(90deg, rgba(34,211,238,0.95) 0%, rgba(56,189,248,0.6) 45%, rgba(236,72,153,0.95) 100%)',
            }}
          >
            <div className="relative rounded-[14.5px] bg-gradient-to-r from-[#09182e]/95 via-[#0b1328]/95 to-[#1f0d2b]/95 px-2.5 sm:px-3.5 py-2 sm:py-2.5 overflow-visible">
              {/* Subtle Electric Arc & Circuit Lines */}
              <svg
                aria-hidden="true"
                viewBox="0 0 360 96"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 w-full h-full opacity-60"
                fill="none"
              >
                <path
                  d="M 118 14 L 146 14 L 160 7 L 178 15 L 198 6 L 214 14 L 242 14"
                  stroke="#67e8f9"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  opacity="0.75"
                />
                <path
                  d="M 78 82 L 106 82 L 118 72 L 136 72"
                  stroke="#38bdf8"
                  strokeWidth="1"
                  opacity="0.45"
                />
                <path
                  d="M 282 82 L 254 82 L 242 72 L 224 72"
                  stroke="#f472b6"
                  strokeWidth="1"
                  opacity="0.45"
                />
              </svg>

              <div className="relative z-10 flex items-center justify-between gap-2">
                {/* Left Avatar: Bot / Player 2 */}
                <div className="relative flex-shrink-0 -mt-5 sm:-mt-6">
                  <div
                    className={`relative w-[68px] h-[74px] sm:w-[78px] sm:h-[84px] rounded-xl overflow-hidden transition-all duration-300 ${
                      isOpponentActive
                        ? 'ring-2 ring-cyan-300 scale-[1.04]'
                        : 'ring-1 ring-cyan-400/40 opacity-85'
                    }`}
                    style={{
                      boxShadow: isOpponentActive
                        ? `0 0 18px ${oColor}, 0 0 28px rgba(34,211,238,0.65)`
                        : '0 0 10px rgba(34,211,238,0.2)',
                    }}
                  >
                    <img
                      src="/avatar-bot.webp"
                      alt={playingVsAI ? 'AI Robot Opponent' : 'Player 2'}
                      width={240}
                      height={273}
                      loading="eager"
                      decoding="async"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                </div>

                {/* Center Badges + Glowing Turn Text */}
                <div className="flex-1 min-w-0 flex flex-col items-center justify-center">
                  {/* Top Row: Opponent Tag & Player Tag */}
                  <div className="w-full flex items-center justify-between gap-1.5 mb-1">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-orbitron font-bold tracking-wide border transition-all ${
                        isOpponentActive
                          ? 'bg-cyan-950/90 border-cyan-300/90 text-white shadow-[0_0_10px_rgba(34,211,238,0.5)]'
                          : 'bg-[#0a162c]/85 border-cyan-400/40 text-slate-200'
                      }`}
                    >
                      {playingVsAI ? 'BOT' : 'P2'}:{' '}
                      <span style={{ color: oColor, textShadow: `0 0 8px ${oColor}` }}>O</span>
                    </span>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-orbitron font-bold tracking-wide border transition-all ${
                        isPlayerActive
                          ? 'bg-pink-950/85 border-pink-400/90 text-white shadow-[0_0_10px_rgba(236,72,153,0.5)]'
                          : 'bg-[#1a102b]/85 border-pink-400/40 text-slate-200'
                      }`}
                    >
                      {playingVsAI ? 'YOU' : 'P1'}:{' '}
                      <span style={{ color: xColor, textShadow: `0 0 8px ${xColor}` }}>X</span>
                    </span>
                  </div>

                  {/* Center Bold Glowing Turn Text */}
                  <p
                    className="font-orbitron font-black text-base sm:text-[21px] tracking-wider text-center leading-tight neon-pulse truncate max-w-full"
                    style={{
                      color: turnTextColor,
                      textShadow: `0 0 12px ${turnTextColor}, 0 0 24px ${turnTextColor}99`,
                    }}
                  >
                    {getTurnStatusLabel()}
                  </p>
                </div>

                {/* Right Avatar: Player (You / P1) */}
                <div className="relative flex-shrink-0 -mt-5 sm:-mt-6">
                  <div
                    className={`relative w-[68px] h-[74px] sm:w-[78px] sm:h-[84px] rounded-xl overflow-hidden transition-all duration-300 ${
                      isPlayerActive
                        ? 'ring-2 ring-pink-400 scale-[1.04]'
                        : 'ring-1 ring-pink-400/40 opacity-85'
                    }`}
                    style={{
                      boxShadow: isPlayerActive
                        ? `0 0 18px ${xColor}, 0 0 28px rgba(236,72,153,0.65)`
                        : '0 0 10px rgba(236,72,153,0.2)',
                    }}
                  >
                    <img
                      src="/avatar-player.webp"
                      alt={playingVsAI ? 'You' : 'Player 1'}
                      width={240}
                      height={302}
                      loading="eager"
                      decoding="async"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Infinity Bolt Real Rule Pill (only shown in Infinity mode — no fake timer added) */}
          {isInfinity && (
            <div className="flex justify-center -mt-2.5 relative z-20">
              <div className="px-3 py-0.5 rounded-full bg-[#0e152c] border border-amber-400/80 shadow-[0_0_12px_rgba(251,191,36,0.35)] flex items-center gap-1.5">
                <Zap className="w-3 h-3 text-amber-300" />
                <span className="font-orbitron text-[10px] font-bold text-amber-200 tracking-wide">
                  MAX 3 MARKS — DASHED VANISHES
                </span>
              </div>
            </div>
          )}
        </section>

        {/* 3. Futuristic Cybernetic Neon Game Board */}
        <section
          className={`w-full mx-auto ${
            size === 3
              ? 'max-w-[356px] sm:max-w-[400px]'
              : size === 4
                ? 'max-w-[380px] sm:max-w-[430px]'
                : 'max-w-[400px] sm:max-w-[450px]'
          }`}
        >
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
        </section>

        {/* 4. Bottom Control Bar */}
        <section className="w-full flex flex-wrap items-center justify-center gap-3 sm:gap-4 pb-2 sm:pb-3">
          {/* Circular Glowing Cyan Undo Button */}
          <button
            type="button"
            onClick={handleUndo}
            disabled={moveHistory.length === 0 || gameOver || isAIThinking}
            title="Undo"
            aria-label="Undo last move"
            className="w-12 h-12 sm:w-[52px] sm:h-[52px] rounded-full flex items-center justify-center bg-[#0a172e]/90 border-[1.5px] border-cyan-400/90 text-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.45),inset_0_0_10px_rgba(34,211,238,0.18)] transition-all duration-150 hover:scale-105 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100"
          >
            <Undo2 className="w-5 h-5 sm:w-6 sm:h-6 drop-shadow-[0_0_6px_rgba(34,211,238,0.85)]" />
          </button>

          {/* Circular Glowing Cyan Restart / New Round Button */}
          <button
            type="button"
            onClick={handleResetGame}
            title="New Game"
            aria-label="Restart round"
            className="w-12 h-12 sm:w-[52px] sm:h-[52px] rounded-full flex items-center justify-center bg-[#0a172e]/90 border-[1.5px] border-cyan-400/90 text-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.45),inset_0_0_10px_rgba(34,211,238,0.18)] transition-all duration-150 hover:scale-105 active:scale-95"
          >
            <RotateCw className="w-5 h-5 sm:w-6 sm:h-6 drop-shadow-[0_0_6px_rgba(34,211,238,0.85)]" />
          </button>

          {/* Infinity Opponent Switcher (preserved for Infinity mode) */}
          {isInfinity && (
            <button
              type="button"
              onClick={handleToggleInfinityOpponent}
              title="Switch Opponent"
              className="h-12 sm:h-[52px] px-4 rounded-full bg-[#0a172e]/90 border-[1.5px] border-cyan-400/85 text-cyan-200 font-orbitron font-bold text-xs shadow-[0_0_14px_rgba(34,211,238,0.38),inset_0_0_10px_rgba(34,211,238,0.16)] transition-transform duration-150 hover:scale-105 active:scale-95"
            >
              {infinityOpponent === 'ai' ? 'Switch to 2P' : 'Switch to AI'}
            </button>
          )}

          {/* Rounded Neon Pink Glassmorphic Reset Score Pill */}
          <button
            type="button"
            onClick={() => {
              soundSystem.playClick();
              onResetSession();
            }}
            title="Reset Score"
            className="h-12 sm:h-[52px] px-6 sm:px-7 rounded-full font-rajdhani font-bold text-base sm:text-lg tracking-wide text-pink-100 border-[1.5px] border-pink-400/95 shadow-[0_0_18px_rgba(236,72,153,0.48),inset_0_0_14px_rgba(236,72,153,0.24)] transition-transform duration-150 hover:scale-105 active:scale-95"
            style={{
              background:
                'linear-gradient(180deg, rgba(131, 24, 67, 0.58) 0%, rgba(74, 14, 48, 0.82) 100%)',
            }}
          >
            Reset Score
          </button>
        </section>
      </main>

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
