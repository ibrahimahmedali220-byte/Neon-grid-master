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

interface ThemePalette {
  leftColor: string;
  rightColor: string;
  lineColor: string;
  tileTintLeft: string;
  tileTintRight: string;
}

const themeMap: Record<string, ThemePalette> = {
  purple: {
    leftColor: '#a855f7',
    rightColor: '#ec4899',
    lineColor: '#c084fc',
    tileTintLeft: 'rgba(168, 85, 247, 0.42)',
    tileTintRight: 'rgba(236, 72, 153, 0.42)',
  },
  green: {
    leftColor: '#22c55e',
    rightColor: '#22d3ee',
    lineColor: '#4ade80',
    tileTintLeft: 'rgba(34, 197, 94, 0.42)',
    tileTintRight: 'rgba(34, 211, 238, 0.42)',
  },
  fire: {
    leftColor: '#f97316',
    rightColor: '#ef4444',
    lineColor: '#fb923c',
    tileTintLeft: 'rgba(249, 115, 22, 0.42)',
    tileTintRight: 'rgba(239, 68, 68, 0.42)',
  },
  ice: {
    leftColor: '#38bdf8',
    rightColor: '#a5f3fc',
    lineColor: '#7dd3fc',
    tileTintLeft: 'rgba(56, 189, 248, 0.42)',
    tileTintRight: 'rgba(165, 243, 252, 0.42)',
  },
  galaxy: {
    leftColor: '#6366f1',
    rightColor: '#d946ef',
    lineColor: '#a78bfa',
    tileTintLeft: 'rgba(99, 102, 241, 0.42)',
    tileTintRight: 'rgba(217, 70, 239, 0.42)',
  },
  ocean: {
    leftColor: '#0ea5e9',
    rightColor: '#38bdf8',
    lineColor: '#38bdf8',
    tileTintLeft: 'rgba(14, 165, 233, 0.42)',
    tileTintRight: 'rgba(56, 189, 248, 0.42)',
  },
  sunset: {
    leftColor: '#f59e0b',
    rightColor: '#ec4899',
    lineColor: '#fbbf24',
    tileTintLeft: 'rgba(245, 158, 11, 0.42)',
    tileTintRight: 'rgba(236, 72, 153, 0.42)',
  },
  midnight: {
    leftColor: '#6366f1',
    rightColor: '#38bdf8',
    lineColor: '#818cf8',
    tileTintLeft: 'rgba(99, 102, 241, 0.42)',
    tileTintRight: 'rgba(56, 189, 248, 0.42)',
  },
  neonwave: {
    leftColor: '#22d3ee',
    rightColor: '#e879f9',
    lineColor: '#e879f9',
    tileTintLeft: 'rgba(34, 211, 238, 0.42)',
    tileTintRight: 'rgba(232, 121, 249, 0.42)',
  },
  retro: {
    leftColor: '#f472b6',
    rightColor: '#fbbf24',
    lineColor: '#f472b6',
    tileTintLeft: 'rgba(244, 114, 182, 0.42)',
    tileTintRight: 'rgba(251, 191, 36, 0.42)',
  },
  matrix: {
    leftColor: '#10b981',
    rightColor: '#34d399',
    lineColor: '#34d399',
    tileTintLeft: 'rgba(16, 185, 129, 0.42)',
    tileTintRight: 'rgba(52, 211, 153, 0.42)',
  },
  aurora: {
    leftColor: '#2dd4bf',
    rightColor: '#818cf8',
    lineColor: '#2dd4bf',
    tileTintLeft: 'rgba(45, 212, 191, 0.42)',
    tileTintRight: 'rgba(129, 140, 248, 0.42)',
  },
  lava: {
    leftColor: '#ef4444',
    rightColor: '#f97316',
    lineColor: '#f87171',
    tileTintLeft: 'rgba(239, 68, 68, 0.42)',
    tileTintRight: 'rgba(249, 115, 22, 0.42)',
  },
  diamond: {
    leftColor: '#67e8f9',
    rightColor: '#e0f2fe',
    lineColor: '#a5f3fc',
    tileTintLeft: 'rgba(103, 232, 249, 0.45)',
    tileTintRight: 'rgba(224, 242, 254, 0.42)',
  },
  tropical: {
    leftColor: '#84cc16',
    rightColor: '#22d3ee',
    lineColor: '#a3e635',
    tileTintLeft: 'rgba(132, 204, 22, 0.42)',
    tileTintRight: 'rgba(34, 211, 238, 0.42)',
  },
  darkrose: {
    leftColor: '#f43f5e',
    rightColor: '#ec4899',
    lineColor: '#fb7185',
    tileTintLeft: 'rgba(244, 63, 94, 0.42)',
    tileTintRight: 'rgba(236, 72, 153, 0.42)',
  },
  cyber: {
    leftColor: '#facc15',
    rightColor: '#22d3ee',
    lineColor: '#fde047',
    tileTintLeft: 'rgba(250, 204, 21, 0.42)',
    tileTintRight: 'rgba(34, 211, 238, 0.42)',
  },
  pastel: {
    leftColor: '#c084fc',
    rightColor: '#f9a8d4',
    lineColor: '#d8b4fe',
    tileTintLeft: 'rgba(192, 132, 252, 0.42)',
    tileTintRight: 'rgba(249, 168, 212, 0.42)',
  },
  blood: {
    leftColor: '#dc2626',
    rightColor: '#f43f5e',
    lineColor: '#ef4444',
    tileTintLeft: 'rgba(220, 38, 38, 0.42)',
    tileTintRight: 'rgba(244, 63, 94, 0.42)',
  },
  default: {
    leftColor: '#22d3ee',
    rightColor: '#f43f97',
    lineColor: '#38bdf8',
    tileTintLeft: 'rgba(56, 228, 255, 0.55)',
    tileTintRight: 'rgba(244, 92, 182, 0.55)',
  },
};

const symbolVariants = {
  hidden: { scale: 0.25, rotate: -18, opacity: 0 },
  visible: {
    scale: 1,
    rotate: 0,
    opacity: 1,
    transition: { type: 'spring' as const, stiffness: 360, damping: 22 },
  },
  fading: {
    scale: [0.94, 0.86, 0.94],
    opacity: [0.38, 0.78, 0.38],
    transition: { duration: 1.1, repeat: Infinity },
  },
  winning: {
    scale: [1, 1.09, 1],
    transition: { duration: 0.65, repeat: Infinity, repeatType: 'reverse' as const },
  },
};

const NeonSymbol: React.FC<{ symbol: 'X' | 'O'; color: string; compact?: boolean }> = React.memo(
  ({ symbol, color, compact }) => {
    if (symbol === 'X') {
      return (
        <svg
          viewBox="0 0 100 100"
          className={cn(
            'overflow-visible pointer-events-none',
            compact ? 'w-[68%] h-[68%]' : 'w-[70%] h-[70%]'
          )}
          style={{
            filter: `drop-shadow(0 0 8px ${color}) drop-shadow(0 0 18px ${color})`,
          }}
          aria-hidden="true"
        >
          {/* Outer Neon Tube Glow */}
          <path
            d="M22 22 L78 78 M78 22 L22 78"
            stroke={color}
            strokeWidth="16"
            strokeLinecap="round"
            opacity="0.92"
          />
          {/* Inner Glossy Tube Bevel */}
          <path
            d="M22 22 L78 78 M78 22 L22 78"
            stroke="#ffffff"
            strokeWidth="6.5"
            strokeLinecap="round"
            opacity="0.88"
          />
          {/* Specular Center Core */}
          <path
            d="M22 22 L78 78 M78 22 L22 78"
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.5"
          />
        </svg>
      );
    }

    return (
      <svg
        viewBox="0 0 100 100"
        className={cn(
          'overflow-visible pointer-events-none',
          compact ? 'w-[68%] h-[68%]' : 'w-[72%] h-[72%]'
        )}
        style={{
          filter: `drop-shadow(0 0 8px ${color}) drop-shadow(0 0 18px ${color})`,
        }}
        aria-hidden="true"
      >
        {/* Outer Neon Ring */}
        <circle
          cx="50"
          cy="50"
          r="31"
          fill="none"
          stroke={color}
          strokeWidth="15"
          opacity="0.92"
        />
        {/* Bright White-Pink Glossy Highlight */}
        <circle
          cx="50"
          cy="50"
          r="31"
          fill="none"
          stroke="#ffffff"
          strokeWidth="5.5"
          opacity="0.85"
        />
        {/* Inner Subtle Core Rim */}
        <circle
          cx="50"
          cy="50"
          r="24.5"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          opacity="0.55"
        />
      </svg>
    );
  }
);
NeonSymbol.displayName = 'NeonSymbol';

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
  gridSize: number;
  colRatio: number;
  palette: ThemePalette;
}>(
  ({
    index,
    cell,
    isWinning,
    isFading,
    hasWinner,
    disabled,
    onClick,
    xColor,
    oColor,
    gridSize,
    colRatio,
    palette,
  }) => {
    const handleClick = useCallback(() => onClick(index), [onClick, index]);
    const color = cell === 'X' ? xColor : oColor;
    const isRightSide = colRatio > 0.55;
    const emptyBorderColor = isRightSide ? palette.tileTintRight : palette.tileTintLeft;
    const activeBorderColor = cell ? color : emptyBorderColor;

    const tileBg = cell
      ? cell === 'X'
        ? 'linear-gradient(145deg, rgba(16, 48, 78, 0.72) 0%, rgba(10, 22, 46, 0.84) 100%)'
        : 'linear-gradient(145deg, rgba(68, 22, 62, 0.7) 0%, rgba(22, 14, 42, 0.84) 100%)'
      : isRightSide
        ? 'linear-gradient(145deg, rgba(44, 24, 62, 0.45) 0%, rgba(15, 22, 44, 0.75) 100%)'
        : 'linear-gradient(145deg, rgba(18, 42, 68, 0.48) 0%, rgba(11, 20, 42, 0.76) 100%)';

    const tileShadow = isWinning
      ? `0 0 18px ${color}, inset 0 0 18px ${color}66`
      : cell
        ? `0 0 12px ${color}45, inset 0 0 14px ${color}26`
        : isRightSide
          ? 'inset 0 0 14px rgba(244, 92, 182, 0.14), 0 0 8px rgba(244, 92, 182, 0.12)'
          : 'inset 0 0 14px rgba(34, 211, 238, 0.14), 0 0 8px rgba(34, 211, 238, 0.12)';

    return (
      <motion.button
        type="button"
        onClick={handleClick}
        disabled={disabled || cell !== null}
        whileHover={!cell && !disabled ? { scale: 1.03 } : undefined}
        whileTap={!cell && !disabled ? { scale: 0.96 } : undefined}
        animate={hasWinner ? { scale: isWinning ? 1.04 : 0.97 } : { scale: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 22 }}
        className={cn(
          'relative aspect-square w-full flex items-center justify-center overflow-hidden transition-shadow duration-200 select-none',
          gridSize === 3 ? 'rounded-2xl' : gridSize === 4 ? 'rounded-xl' : 'rounded-lg',
          isFading ? 'border-2 border-dashed border-amber-400/85' : 'border-[1.5px]',
          !cell && !disabled && 'cursor-pointer hover:brightness-125',
          cell && 'cursor-default'
        )}
        style={{
          background: tileBg,
          borderColor: isFading ? undefined : activeBorderColor,
          boxShadow: tileShadow,
        }}
        aria-label={`Cell ${index + 1}${cell ? `, ${cell}` : ', empty'}`}
      >
        {/* Subtle Internal Cyber-Grid Tech Etching */}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-35"
          fill="none"
        >
          {/* Inner rounded square frame */}
          <rect
            x="11"
            y="11"
            width="78"
            height="78"
            rx="10"
            stroke={isRightSide ? palette.rightColor : palette.leftColor}
            strokeWidth="0.9"
            strokeOpacity="0.65"
          />
          {/* Subtle crosshair gridlines */}
          <line
            x1="28"
            y1="11"
            x2="28"
            y2="89"
            stroke={isRightSide ? palette.rightColor : palette.leftColor}
            strokeWidth="0.6"
            strokeOpacity="0.4"
          />
          <line
            x1="72"
            y1="11"
            x2="72"
            y2="89"
            stroke={isRightSide ? palette.rightColor : palette.leftColor}
            strokeWidth="0.6"
            strokeOpacity="0.4"
          />
          <line
            x1="11"
            y1="28"
            x2="89"
            y2="28"
            stroke={isRightSide ? palette.rightColor : palette.leftColor}
            strokeWidth="0.6"
            strokeOpacity="0.4"
          />
          <line
            x1="11"
            y1="72"
            x2="89"
            y2="72"
            stroke={isRightSide ? palette.rightColor : palette.leftColor}
            strokeWidth="0.6"
            strokeOpacity="0.4"
          />
          {/* Corner micro nodes */}
          <rect x="26.5" y="26.5" width="3" height="3" fill={isRightSide ? palette.rightColor : palette.leftColor} opacity="0.7" />
          <rect x="70.5" y="26.5" width="3" height="3" fill={isRightSide ? palette.rightColor : palette.leftColor} opacity="0.7" />
          <rect x="26.5" y="70.5" width="3" height="3" fill={isRightSide ? palette.rightColor : palette.leftColor} opacity="0.7" />
          <circle cx="80" cy="80" r="3.2" stroke={isRightSide ? palette.rightColor : palette.leftColor} strokeWidth="0.9" opacity="0.65" />
          {/* Micro tick marks */}
          <path
            d="M42 84 V88 M46 84 V88 M50 84 V88"
            stroke={isRightSide ? palette.rightColor : palette.leftColor}
            strokeWidth="1"
            opacity="0.6"
          />
        </svg>

        {/* Top subtle glass specular reflection */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-2 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent"
        />

        {/* Neon X / O Piece */}
        {cell && (
          <motion.div
            key={`${index}-${cell}`}
            variants={symbolVariants}
            initial="hidden"
            animate={isWinning ? 'winning' : isFading ? 'fading' : 'visible'}
            className="relative z-10 w-full h-full flex items-center justify-center"
          >
            <NeonSymbol symbol={cell} color={color} compact={gridSize > 3} />
          </motion.div>
        )}

        {/* Infinity Bolt Next-To-Vanish Tag */}
        {isFading && !hasWinner && (
          <span className="absolute bottom-1 right-1.5 z-20 px-1 py-0.5 rounded bg-amber-950/90 border border-amber-400/60 text-[8px] sm:text-[9px] font-orbitron font-bold text-amber-300 uppercase leading-none">
            next
          </span>
        )}
      </motion.button>
    );
  }
);
GameCell.displayName = 'GameCell';

const GameBoard: React.FC<GameBoardProps> = ({
  board,
  onCellClick,
  winningLine,
  xColor,
  oColor,
  theme,
  disabled = false,
  gridSize = 3,
  fadingIndex = null,
}) => {
  const palette = themeMap[theme] || themeMap.default;
  const winSet = useMemo(() => new Set(winningLine || []), [winningLine]);
  const hasWinner = winningLine !== null && winningLine.length >= 2;

  // Compute normalized 0..100 SVG coordinates for the winning laser line
  const winLineCoords = useMemo(() => {
    if (!winningLine || winningLine.length < 2) return null;
    const startIdx = winningLine[0];
    const endIdx = winningLine[winningLine.length - 1];
    const startRow = Math.floor(startIdx / gridSize);
    const startCol = startIdx % gridSize;
    const endRow = Math.floor(endIdx / gridSize);
    const endCol = endIdx % gridSize;
    const cellSpan = 100 / gridSize;
    const winnerSymbol = board[startIdx];
    const strokeColor = winnerSymbol === 'O' ? oColor : xColor;
    return {
      x1: startCol * cellSpan + cellSpan / 2,
      y1: startRow * cellSpan + cellSpan / 2,
      x2: endCol * cellSpan + cellSpan / 2,
      y2: endRow * cellSpan + cellSpan / 2,
      color: strokeColor,
    };
  }, [winningLine, gridSize, board, xColor, oColor]);

  const gradientId = `board-frame-grad-${theme || 'default'}`;

  return (
    <motion.div
      className="relative w-full p-[14px] sm:p-[18px]"
      initial={{ scale: 0.94, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.25 }}
    >
      {/* Ambient Dual-Tone Neon Aura Behind Frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-2 rounded-[30px] opacity-45 blur-xl"
        style={{
          background: `linear-gradient(125deg, ${palette.leftColor}55 0%, transparent 45%, ${palette.rightColor}55 100%)`,
        }}
      />

      {/* Sci-Fi Cybernetic Neon Outer Frame SVG */}
      <svg
        aria-hidden="true"
        viewBox="0 0 400 400"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={palette.leftColor} />
            <stop offset="50%" stopColor="#67e8f9" />
            <stop offset="100%" stopColor={palette.rightColor} />
          </linearGradient>
          <linearGradient id={`${gradientId}-soft`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={palette.leftColor} stopOpacity="0.45" />
            <stop offset="100%" stopColor={palette.rightColor} stopOpacity="0.45" />
          </linearGradient>
        </defs>

        {/* Main Chamfered Sci-Fi Outer Frame with Glow */}
        <path
          d="M 28 10 H 112 L 122 18 H 278 L 288 10 H 372 L 390 28 V 112 L 382 122 V 278 L 390 288 V 372 L 372 390 H 288 L 278 382 H 122 L 112 390 H 28 L 10 372 V 288 L 18 278 V 122 L 10 112 V 28 Z"
          fill="rgba(7, 13, 28, 0.86)"
          stroke={`url(#${gradientId})`}
          strokeWidth="3.2"
          style={{
            filter: `drop-shadow(0 0 7px ${palette.leftColor}99) drop-shadow(0 0 12px ${palette.rightColor}66)`,
          }}
        />

        {/* Secondary Inner Tech Contour Line */}
        <path
          d="M 34 18 H 106 L 116 25 H 284 L 294 18 H 366 L 382 34 V 106 L 375 116 V 284 L 382 294 V 366 L 366 382 H 294 L 284 375 H 116 L 106 382 H 34 L 18 366 V 294 L 25 284 V 116 L 18 106 V 34 Z"
          fill="none"
          stroke={`url(#${gradientId}-soft)`}
          strokeWidth="1.2"
        />

        {/* Top & Bottom Center Glowing Accent Bars */}
        <line
          x1="158"
          y1="14"
          x2="242"
          y2="14"
          stroke="#e0f2fe"
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.9"
        />
        <line
          x1="158"
          y1="386"
          x2="242"
          y2="386"
          stroke="#e0f2fe"
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.85"
        />

        {/* Cyber Corner Tech Slashes */}
        <path d="M 118 8 L 124 14 M 126 8 L 132 14 M 134 8 L 140 14" stroke={palette.leftColor} strokeWidth="1.8" opacity="0.85" />
        <path d="M 260 14 L 266 8 M 268 14 L 274 8 M 276 14 L 282 8" stroke={palette.rightColor} strokeWidth="1.8" opacity="0.85" />

        {/* Subtle Side Electric Energy Arcs */}
        <path
          d="M 7 152 L 3 176 L 9 198 L 4 226 L 8 248"
          fill="none"
          stroke={palette.leftColor}
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.7"
        />
        <path
          d="M 393 152 L 397 176 L 391 198 L 396 226 L 392 248"
          fill="none"
          stroke={palette.rightColor}
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.7"
        />
      </svg>

      {/* Inner Board Container with Neon Divider Lines */}
      <div className="relative z-10 p-2 sm:p-2.5 rounded-2xl bg-[#070e20]/75">
        {/* Crisp Translucent Neon Grid Dividers (visible between tiles) */}
        <div className="pointer-events-none absolute inset-2 sm:inset-2.5">
          {Array.from({ length: gridSize - 1 }).map((_, idx) => {
            const pct = ((idx + 1) / gridSize) * 100;
            return (
              <React.Fragment key={idx}>
                <div
                  className="absolute top-1 bottom-1 w-[1.5px] -translate-x-1/2 opacity-50"
                  style={{
                    left: `${pct}%`,
                    background: `linear-gradient(180deg, ${palette.leftColor}40, ${palette.leftColor}cc, ${palette.rightColor}80)`,
                  }}
                />
                <div
                  className="absolute left-1 right-1 h-[1.5px] -translate-y-1/2 opacity-50"
                  style={{
                    top: `${pct}%`,
                    background: `linear-gradient(90deg, ${palette.leftColor}cc, #67e8f999, ${palette.rightColor}cc)`,
                  }}
                />
              </React.Fragment>
            );
          })}
        </div>

        {/* Interactive Tile Grid */}
        <div
          className={cn(
            'relative grid',
            gridSize === 3 ? 'gap-2.5 sm:gap-3' : gridSize === 4 ? 'gap-2' : 'gap-1.5'
          )}
          style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
        >
          {board.map((cell, index) => {
            const col = index % gridSize;
            const colRatio = gridSize > 1 ? col / (gridSize - 1) : 0;
            return (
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
                gridSize={gridSize}
                colRatio={colRatio}
                palette={palette}
              />
            );
          })}

          {/* Bright Laser / Electric Winning Line Overlay */}
          {winLineCoords && (
            <svg
              aria-hidden="true"
              viewBox="0 0 100 100"
              className="pointer-events-none absolute inset-0 w-full h-full z-20 overflow-visible"
            >
              {/* Wide Outer Plasma Glow */}
              <motion.line
                x1={winLineCoords.x1}
                y1={winLineCoords.y1}
                x2={winLineCoords.x2}
                y2={winLineCoords.y2}
                stroke={winLineCoords.color}
                strokeWidth="4.2"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 0.85 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                style={{
                  filter: `drop-shadow(0 0 6px ${winLineCoords.color}) drop-shadow(0 0 14px ${winLineCoords.color})`,
                }}
              />
              {/* Bright White Laser Core */}
              <motion.line
                x1={winLineCoords.x1}
                y1={winLineCoords.y1}
                x2={winLineCoords.x2}
                y2={winLineCoords.y2}
                stroke="#ffffff"
                strokeWidth="1.6"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
              />
            </svg>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default React.memo(GameBoard);
