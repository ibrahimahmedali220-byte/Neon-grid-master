import React, { useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { Board, Player } from '@/lib/gameAI';

interface GameBoardProps {
  board: Board;
  onCellClick: (index: number) => void;
  winningLine: number[] | null;
  xColor: string;
  oColor: string;
  theme: string;
  disabled?: boolean;
  gridSize?: number;
  fadingIndex?: number | null;
}

const themeMap: Record<string, { border: string; glow: string; line: string; lineColor: string }> = {
  purple: {
    border: 'border-purple-500',
    glow: 'shadow-neon-purple',
    line: 'bg-purple-500/30',
    lineColor: 'hsl(270, 100%, 60%)',
  },
  green: {
    border: 'border-green-400',
    glow: 'shadow-[0_0_20px_hsl(150_100%_50%/0.5)]',
    line: 'bg-green-400/30',
    lineColor: 'hsl(150, 100%, 50%)',
  },
  fire: {
    border: 'border-orange-500',
    glow: 'shadow-[0_0_20px_hsl(30_100%_55%/0.5)]',
    line: 'bg-orange-500/30',
    lineColor: 'hsl(30, 100%, 55%)',
  },
  ice: {
    border: 'border-sky-300',
    glow: 'shadow-[0_0_20px_hsl(198_93%_65%/0.5)]',
    line: 'bg-sky-300/30',
    lineColor: 'hsl(198, 93%, 65%)',
  },
  galaxy: {
    border: 'border-violet-400',
    glow: 'shadow-[0_0_22px_hsl(265_90%_65%/0.55)]',
    line: 'bg-violet-500/30',
    lineColor: 'hsl(265, 90%, 65%)',
  },
  ocean: {
    border: 'border-blue-400',
    glow: 'shadow-[0_0_20px_hsl(210_100%_55%/0.5)]',
    line: 'bg-blue-400/30',
    lineColor: 'hsl(210, 100%, 55%)',
  },
  sunset: {
    border: 'border-amber-400',
    glow: 'shadow-[0_0_20px_hsl(38_95%_55%/0.5)]',
    line: 'bg-amber-400/30',
    lineColor: 'hsl(38, 95%, 55%)',
  },
  midnight: {
    border: 'border-indigo-500',
    glow: 'shadow-[0_0_20px_hsl(235_80%_60%/0.5)]',
    line: 'bg-indigo-500/30',
    lineColor: 'hsl(235, 80%, 60%)',
  },
  neonwave: {
    border: 'border-fuchsia-400',
    glow: 'shadow-[0_0_22px_hsl(300_100%_60%/0.55)]',
    line: 'bg-fuchsia-400/30',
    lineColor: 'hsl(300, 100%, 60%)',
  },
  retro: {
    border: 'border-pink-400',
    glow: 'shadow-[0_0_20px_hsl(330_95%_60%/0.5)]',
    line: 'bg-pink-400/30',
    lineColor: 'hsl(330, 95%, 60%)',
  },
  matrix: {
    border: 'border-emerald-400',
    glow: 'shadow-[0_0_22px_hsl(145_100%_45%/0.55)]',
    line: 'bg-emerald-500/30',
    lineColor: 'hsl(145, 100%, 45%)',
  },
  aurora: {
    border: 'border-teal-300',
    glow: 'shadow-[0_0_22px_hsl(170_90%_55%/0.55)]',
    line: 'bg-teal-400/30',
    lineColor: 'hsl(170, 90%, 55%)',
  },
  lava: {
    border: 'border-red-500',
    glow: 'shadow-[0_0_22px_hsl(8_95%_55%/0.55)]',
    line: 'bg-red-500/30',
    lineColor: 'hsl(8, 95%, 55%)',
  },
  diamond: {
    border: 'border-cyan-200',
    glow: 'shadow-[0_0_24px_hsl(188_95%_78%/0.55)]',
    line: 'bg-cyan-200/30',
    lineColor: 'hsl(188, 95%, 78%)',
  },
  tropical: {
    border: 'border-lime-400',
    glow: 'shadow-[0_0_20px_hsl(88_90%_55%/0.5)]',
    line: 'bg-lime-400/30',
    lineColor: 'hsl(88, 90%, 55%)',
  },
  darkrose: {
    border: 'border-rose-500',
    glow: 'shadow-[0_0_20px_hsl(345_85%_55%/0.5)]',
    line: 'bg-rose-500/30',
    lineColor: 'hsl(345, 85%, 55%)',
  },
  cyber: {
    border: 'border-yellow-400',
    glow: 'shadow-[0_0_22px_hsl(50_100%_55%/0.55)]',
    line: 'bg-yellow-400/30',
    lineColor: 'hsl(50, 100%, 55%)',
  },
  pastel: {
    border: 'border-purple-300',
    glow: 'shadow-[0_0_20px_hsl(280_80%_78%/0.5)]',
    line: 'bg-purple-300/30',
    lineColor: 'hsl(280, 80%, 78%)',
  },
  blood: {
    border: 'border-red-600',
    glow: 'shadow-[0_0_22px_hsl(0_90%_48%/0.55)]',
    line: 'bg-red-600/30',
    lineColor: 'hsl(0, 90%, 48%)',
  },
  default: {
    border: 'border-primary',
    glow: 'shadow-neon',
    line: 'bg-primary/30',
    lineColor: 'hsl(200, 100%, 60%)',
  },
};

const symbolVariants = {
  hidden: { scale: 0, rotate: -180, opacity: 0 },
  visible: {
    scale: 1, rotate: 0, opacity: 1,
    transition: { type: 'spring' as const, stiffness: 260, damping: 20, duration: 0.5 }
  },
  fading: {
    scale: [0.95, 0.88, 0.95],
    opacity: [0.35, 0.72, 0.35],
    transition: { duration: 1.1, repeat: Infinity }
  },
  winning: {
    scale: [1, 1.15, 1],
    transition: { duration: 0.7, repeat: Infinity, repeatType: 'reverse' as const }
  }
};

const cellVariants = {
  hover: { scale: 1.05, transition: { duration: 0.2 } },
  tap: { scale: 0.95 }
};

// Memoized cell component to prevent unnecessary re-renders
const GameCell = React.memo<{
  index: number;
  cell: Player;
  isWinning: boolean;
  isFading: boolean;
  hasWinner: boolean;
  disabled: boolean;
  onClick: (index: number) => void;
  xColor: string;
  oColor: string;
  textSizeClass: string;
  cellSizeClass: string;
  borderClass: string;
  lineClass: string;
  winColor: string;
}>(({ index, cell, isWinning, isFading, hasWinner, disabled, onClick, xColor, oColor, textSizeClass, cellSizeClass, borderClass, lineClass, winColor }) => {
  const handleClick = useCallback(() => onClick(index), [onClick, index]);
  const color = cell === 'X' ? xColor : oColor;

  return (
    <motion.button
      onClick={handleClick}
      disabled={disabled || cell !== null}
      variants={cellVariants}
      whileHover={!cell && !disabled ? "hover" : undefined}
      whileTap={!cell && !disabled ? "tap" : undefined}
      animate={hasWinner ? { scale: isWinning ? 1.14 : 1.06 } : { scale: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 18 }}
      className={cn(
        "relative aspect-square flex items-center justify-center rounded-xl transition-colors duration-200",
        "bg-card/50 border-2",
        isFading ? "border-dashed border-amber-400/70" : borderClass,
        !cell && !disabled && "hover:bg-primary/20 cursor-pointer",
        cell && "cursor-default",
        isWinning && lineClass,
        cellSizeClass
      )}
      style={isWinning ? { boxShadow: `0 0 16px ${winColor}, 0 0 34px ${winColor}` } : undefined}
    >
      {cell && (
        <motion.span
          key={`${index}-${cell}`}
          variants={symbolVariants}
          initial="hidden"
          animate={isWinning ? "winning" : isFading ? "fading" : "visible"}
          className={`${textSizeClass} font-orbitron font-black`}
          style={{ color, textShadow: `0 0 20px ${color}, 0 0 40px ${color}, 0 0 60px ${color}` }}
        >
          {cell}
        </motion.span>
      )}
      {isFading && !hasWinner && (
        <span className="absolute bottom-1 right-1.5 text-[9px] font-orbitron text-amber-300/90 uppercase">
          next
        </span>
      )}
    </motion.button>
  );
});
GameCell.displayName = 'GameCell';

const GameBoard: React.FC<GameBoardProps> = ({
  board, onCellClick, winningLine, xColor, oColor, theme, disabled = false, gridSize = 3, fadingIndex = null,
}) => {
  const themeStyles = themeMap[theme] || themeMap.default;
  const winSet = useMemo(() => new Set(winningLine || []), [winningLine]);
  const hasWinner = winningLine !== null;

  const textSizeClass = gridSize === 3
    ? 'text-5xl sm:text-6xl md:text-7xl'
    : gridSize === 4
    ? 'text-3xl sm:text-4xl md:text-5xl'
    : 'text-2xl sm:text-3xl md:text-4xl';

  const cellSizeClass = gridSize === 3
    ? 'min-h-[80px] sm:min-h-[100px] md:min-h-[120px]'
    : gridSize === 4
    ? 'min-h-[60px] sm:min-h-[75px] md:min-h-[90px]'
    : 'min-h-[50px] sm:min-h-[60px] md:min-h-[70px]';

  return (
    <motion.div
      className={cn("glass-card p-4 sm:p-6 rounded-2xl", themeStyles.glow)}
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <div
        className="relative grid gap-2 sm:gap-3"
        style={{ gridTemplateColumns: `repeat(${gridSize}, 1fr)` }}
      >
        {board.map((cell, index) => (
          <GameCell
            key={index}
            index={index}
            cell={cell}
            isWinning={winSet.has(index)}
            isFading={fadingIndex === index}
            hasWinner={hasWinner}
            disabled={disabled}
            onClick={onCellClick}
            xColor={xColor}
            oColor={oColor}
            textSizeClass={textSizeClass}
            cellSizeClass={cellSizeClass}
            borderClass={themeStyles.border}
            lineClass={themeStyles.line}
            winColor={themeStyles.lineColor}
          />
        ))}
      </div>
    </motion.div>
  );
};

export default React.memo(GameBoard);
