// Tic Tac Toe AI Logic

export type Player = 'X' | 'O' | null;
export type Board = Player[];
export type Difficulty = 'easy' | 'medium' | 'hard';

// ============= 3×3 Logic =============

export const WINNING_COMBINATIONS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export const checkWinner = (board: Board): { winner: Player; line: number[] | null } => {
  for (const combo of WINNING_COMBINATIONS) {
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line: combo };
    }
  }
  return { winner: null, line: null };
};

export const isBoardFull = (board: Board): boolean => {
  return board.every(cell => cell !== null);
};

export const getAvailableMoves = (board: Board): number[] => {
  return board.reduce<number[]>((moves, cell, index) => {
    if (cell === null) moves.push(index);
    return moves;
  }, []);
};

// Minimax for 3×3
const minimax = (
  board: Board, depth: number, isMaximizing: boolean, alpha: number, beta: number
): number => {
  const { winner } = checkWinner(board);
  if (winner === 'O') return 10 - depth;
  if (winner === 'X') return depth - 10;
  if (isBoardFull(board)) return 0;

  if (isMaximizing) {
    let maxEval = -Infinity;
    for (const move of getAvailableMoves(board)) {
      const newBoard = [...board];
      newBoard[move] = 'O';
      const evaluation = minimax(newBoard, depth + 1, false, alpha, beta);
      maxEval = Math.max(maxEval, evaluation);
      alpha = Math.max(alpha, evaluation);
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of getAvailableMoves(board)) {
      const newBoard = [...board];
      newBoard[move] = 'X';
      const evaluation = minimax(newBoard, depth + 1, true, alpha, beta);
      minEval = Math.min(minEval, evaluation);
      beta = Math.min(beta, evaluation);
      if (beta <= alpha) break;
    }
    return minEval;
  }
};

const getBestMove = (board: Board): number => {
  let bestScore = -Infinity;
  let bestMove = -1;
  for (const move of getAvailableMoves(board)) {
    const newBoard = [...board];
    newBoard[move] = 'O';
    const score = minimax(newBoard, 0, false, -Infinity, Infinity);
    if (score > bestScore) { bestScore = score; bestMove = move; }
  }
  return bestMove;
};

const getRandomMove = (board: Board): number => {
  const available = getAvailableMoves(board);
  return available[Math.floor(Math.random() * available.length)];
};

const getSmartMove = (board: Board): number => {
  for (const move of getAvailableMoves(board)) {
    const nb = [...board]; nb[move] = 'O';
    if (checkWinner(nb).winner === 'O') return move;
  }
  for (const move of getAvailableMoves(board)) {
    const nb = [...board]; nb[move] = 'X';
    if (checkWinner(nb).winner === 'X') return move;
  }
  if (board[4] === null) return 4;
  const corners = [0, 2, 6, 8].filter(i => board[i] === null);
  if (corners.length > 0) return corners[Math.floor(Math.random() * corners.length)];
  return getRandomMove(board);
};

export const getAIMove = (board: Board, difficulty: Difficulty): number => {
  const available = getAvailableMoves(board);
  if (available.length === 0) return -1;
  switch (difficulty) {
    case 'easy': return getRandomMove(board);
    case 'medium': return Math.random() > 0.5 ? getSmartMove(board) : getRandomMove(board);
    case 'hard': return getBestMove(board);
    default: return getRandomMove(board);
  }
};

// ============= N×N Logic (4×4, 5×5) =============

// Generate winning combinations for NxN board with winLength in a row
export const generateWinningCombinations = (size: number, winLength: number): number[][] => {
  const combos: number[][] = [];

  for (let r = 0; r < size; r++) {
    for (let c = 0; c <= size - winLength; c++) {
      // Rows
      combos.push(Array.from({ length: winLength }, (_, i) => r * size + c + i));
      // Columns (transpose)
      combos.push(Array.from({ length: winLength }, (_, i) => (c + i) * size + r));
    }
  }

  // Diagonals
  for (let r = 0; r <= size - winLength; r++) {
    for (let c = 0; c <= size - winLength; c++) {
      combos.push(Array.from({ length: winLength }, (_, i) => (r + i) * size + (c + i)));
      combos.push(Array.from({ length: winLength }, (_, i) => (r + i) * size + (c + winLength - 1 - i)));
    }
  }

  return combos;
};

export const checkWinnerNxN = (board: Board, size: number, winLength: number): { winner: Player; line: number[] | null } => {
  const combos = generateWinningCombinations(size, winLength);
  for (const combo of combos) {
    const first = board[combo[0]];
    if (first && combo.every(i => board[i] === first)) {
      return { winner: first, line: combo };
    }
  }
  return { winner: null, line: null };
};

export const isBoardFullNxN = (board: Board): boolean => {
  return board.every(cell => cell !== null);
};

// Smart AI for NxN boards (heuristic-based, not minimax due to large state space)
export const getAIMoveNxN = (board: Board, size: number, winLength: number, difficulty: Difficulty): number => {
  const available = getAvailableMoves(board);
  if (available.length === 0) return -1;

  if (difficulty === 'easy') {
    return available[Math.floor(Math.random() * available.length)];
  }

  const combos = generateWinningCombinations(size, winLength);

  // Check if AI can win
  for (const move of available) {
    const nb = [...board]; nb[move] = 'O';
    if (checkWinnerNxN(nb, size, winLength).winner === 'O') return move;
  }

  // Block player from winning
  for (const move of available) {
    const nb = [...board]; nb[move] = 'X';
    if (checkWinnerNxN(nb, size, winLength).winner === 'X') return move;
  }

  if (difficulty === 'medium' && Math.random() < 0.3) {
    return available[Math.floor(Math.random() * available.length)];
  }

  // Heuristic: score each move
  let bestScore = -Infinity;
  let bestMove = available[0];

  for (const move of available) {
    let score = 0;
    const nb = [...board]; nb[move] = 'O';

    for (const combo of combos) {
      if (!combo.includes(move)) continue;
      const oCount = combo.filter(i => nb[i] === 'O').length;
      const xCount = combo.filter(i => nb[i] === 'X').length;
      
      if (xCount === 0) score += oCount * oCount; // Building toward win
      if (oCount === 0 && xCount >= winLength - 2) score += xCount * 3; // Blocking
    }

    // Prefer center
    const center = Math.floor(size / 2);
    const r = Math.floor(move / size);
    const c = move % size;
    const distFromCenter = Math.abs(r - center) + Math.abs(c - center);
    score += Math.max(0, size - distFromCenter);

    if (score > bestScore) { bestScore = score; bestMove = move; }
  }

  return bestMove;
};

// Get win length for a board size
export const getWinLength = (size: number): number => {
  if (size === 3) return 3;
  if (size === 4) return 4;
  return 5; // 5×5 needs 5 in a row
};

// Create empty board for given size
export const createEmptyBoard = (size: number): Board => {
  return Array(size * size).fill(null);
};

// ============= Infinity / Bolt Mode (Max 3 Marks Per Player, No Draws) =============

export const applyInfinityMove = (
  board: Board,
  xQueue: number[],
  oQueue: number[],
  index: number,
  player: 'X' | 'O'
): { board: Board; xQueue: number[]; oQueue: number[]; removedIndex: number | null } => {
  const newBoard = [...board];
  const nextX = [...xQueue];
  const nextO = [...oQueue];
  let removedIndex: number | null = null;

  if (player === 'X') {
    if (nextX.length >= 3) {
      removedIndex = nextX.shift()!;
      newBoard[removedIndex] = null;
    }
    nextX.push(index);
  } else {
    if (nextO.length >= 3) {
      removedIndex = nextO.shift()!;
      newBoard[removedIndex] = null;
    }
    nextO.push(index);
  }

  newBoard[index] = player;
  return { board: newBoard, xQueue: nextX, oQueue: nextO, removedIndex };
};

const scoreInfinityPosition = (board: Board): number => {
  let score = 0;
  for (const combo of WINNING_COMBINATIONS) {
    const oCount = combo.filter((i) => board[i] === 'O').length;
    const xCount = combo.filter((i) => board[i] === 'X').length;
    if (oCount === 2 && xCount === 0) score += 5;
    if (xCount === 2 && oCount === 0) score -= 5;
  }
  if (board[4] === 'O') score += 3;
  if (board[4] === 'X') score -= 3;
  return score;
};

const infinityMinimax = (
  board: Board,
  xQueue: number[],
  oQueue: number[],
  depth: number,
  isMaximizing: boolean,
  alpha: number,
  beta: number
): number => {
  const { winner } = checkWinner(board);
  if (winner === 'O') return 100 + depth;
  if (winner === 'X') return -100 - depth;
  if (depth === 0) return scoreInfinityPosition(board);

  const moves = getAvailableMoves(board);
  if (isMaximizing) {
    let best = -Infinity;
    for (const move of moves) {
      const next = applyInfinityMove(board, xQueue, oQueue, move, 'O');
      const val = infinityMinimax(next.board, next.xQueue, next.oQueue, depth - 1, false, alpha, beta);
      best = Math.max(best, val);
      alpha = Math.max(alpha, val);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const move of moves) {
      const next = applyInfinityMove(board, xQueue, oQueue, move, 'X');
      const val = infinityMinimax(next.board, next.xQueue, next.oQueue, depth - 1, true, alpha, beta);
      best = Math.min(best, val);
      beta = Math.min(beta, val);
      if (beta <= alpha) break;
    }
    return best;
  }
};

export const getInfinityAIMove = (
  board: Board,
  xQueue: number[],
  oQueue: number[],
  difficulty: Difficulty
): number => {
  const available = getAvailableMoves(board);
  if (available.length === 0) return -1;

  if (difficulty === 'easy') {
    return available[Math.floor(Math.random() * available.length)];
  }

  // Always take an immediate win (accounting for oldest O vanishing)
  for (const move of available) {
    const next = applyInfinityMove(board, xQueue, oQueue, move, 'O');
    if (checkWinner(next.board).winner === 'O') return move;
  }

  // Always block an immediate X win (accounting for oldest X vanishing)
  for (const move of available) {
    const next = applyInfinityMove(board, xQueue, oQueue, move, 'X');
    if (checkWinner(next.board).winner === 'X') return move;
  }

  if (difficulty === 'medium') {
    if (Math.random() < 0.35) {
      return available[Math.floor(Math.random() * available.length)];
    }
    if (board[4] === null) return 4;
    const corners = [0, 2, 6, 8].filter((i) => board[i] === null);
    if (corners.length > 0) return corners[Math.floor(Math.random() * corners.length)];
    return available[Math.floor(Math.random() * available.length)];
  }

  // Hard: 4-ply Infinity-aware alpha-beta search
  let bestScore = -Infinity;
  let bestMove = available[0];
  for (const move of available) {
    const next = applyInfinityMove(board, xQueue, oQueue, move, 'O');
    const score = infinityMinimax(next.board, next.xQueue, next.oQueue, 4, false, -Infinity, Infinity);
    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }
  return bestMove;
};
