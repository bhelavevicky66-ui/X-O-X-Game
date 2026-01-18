
import { Player, Difficulty } from '../types';

export const getWinningLength = (size: number): number => {
  if (size === 3) return 3;
  return 4; // 4 in a row for 4x4 and 5x5
};

export const checkWinner = (board: Player[], size: number) => {
  const winLen = getWinningLength(size);
  const winPaths: number[][] = [];

  // Rows
  for (let r = 0; r < size; r++) {
    for (let c = 0; c <= size - winLen; c++) {
      const path = [];
      for (let k = 0; k < winLen; k++) path.push(r * size + (c + k));
      winPaths.push(path);
    }
  }

  // Columns
  for (let c = 0; c < size; c++) {
    for (let r = 0; r <= size - winLen; r++) {
      const path = [];
      for (let k = 0; k < winLen; k++) path.push((r + k) * size + c);
      winPaths.push(path);
    }
  }

  // Diagonals (down-right)
  for (let r = 0; r <= size - winLen; r++) {
    for (let c = 0; c <= size - winLen; c++) {
      const path = [];
      for (let k = 0; k < winLen; k++) path.push((r + k) * size + (c + k));
      winPaths.push(path);
    }
  }

  // Diagonals (down-left)
  for (let r = 0; r <= size - winLen; r++) {
    for (let c = winLen - 1; c < size; c++) {
      const path = [];
      for (let k = 0; k < winLen; k++) path.push((r + k) * size + (c - k));
      winPaths.push(path);
    }
  }

  for (const path of winPaths) {
    const symbols = path.map(idx => board[idx]);
    if (symbols[0] && symbols.every(s => s === symbols[0])) {
      return { winner: symbols[0], path };
    }
  }

  if (board.every(cell => cell !== null)) {
    return { winner: 'DRAW' as const, path: null };
  }

  return null;
};

// AI Logic
export const getAiMove = (
  board: Player[],
  size: number,
  difficulty: Difficulty,
  blocked: number[]
): number => {
  const availableMoves = board
    .map((cell, idx) => (cell === null && !blocked.includes(idx) ? idx : null))
    .filter((idx): idx is number => idx !== null);

  if (availableMoves.length === 0) return -1;

  if (difficulty === Difficulty.EASY) {
    return availableMoves[Math.floor(Math.random() * availableMoves.length)];
  }

  if (difficulty === Difficulty.MEDIUM || difficulty === Difficulty.HARD) {
    // Check if AI can win in one move
    for (const move of availableMoves) {
      const copy = [...board];
      copy[move] = 'O';
      if (checkWinner(copy, size)?.winner === 'O') return move;
    }

    // Check if Player can win in one move and block it
    for (const move of availableMoves) {
      const copy = [...board];
      copy[move] = 'X';
      if (checkWinner(copy, size)?.winner === 'X') return move;
    }

    if (difficulty === Difficulty.MEDIUM) {
      return availableMoves[Math.floor(Math.random() * availableMoves.length)];
    }

    // Hard AI - Depth limited Minimax for performance on larger boards
    const depth = size > 3 ? 4 : 9;
    let bestScore = -Infinity;
    let move = availableMoves[0];

    for (const m of availableMoves) {
      const copy = [...board];
      copy[m] = 'O';
      const score = minimax(copy, size, 0, false, -Infinity, Infinity, depth, blocked);
      if (score > bestScore) {
        bestScore = score;
        move = m;
      }
    }
    return move;
  }

  return availableMoves[0];
};

const minimax = (
  board: Player[],
  size: number,
  depth: number,
  isMaximizing: boolean,
  alpha: number,
  beta: number,
  maxDepth: number,
  blocked: number[]
): number => {
  const result = checkWinner(board, size);
  if (result?.winner === 'O') return 100 - depth;
  if (result?.winner === 'X') return depth - 100;
  if (result?.winner === 'DRAW' || depth >= maxDepth) return 0;

  const availableMoves = board
    .map((cell, idx) => (cell === null && !blocked.includes(idx) ? idx : null))
    .filter((idx): idx is number => idx !== null);

  if (isMaximizing) {
    let bestScore = -Infinity;
    for (const move of availableMoves) {
      board[move] = 'O';
      const score = minimax(board, size, depth + 1, false, alpha, beta, maxDepth, blocked);
      board[move] = null;
      bestScore = Math.max(score, bestScore);
      alpha = Math.max(alpha, score);
      if (beta <= alpha) break;
    }
    return bestScore;
  } else {
    let bestScore = Infinity;
    for (const move of availableMoves) {
      board[move] = 'X';
      const score = minimax(board, size, depth + 1, true, alpha, beta, maxDepth, blocked);
      board[move] = null;
      bestScore = Math.min(score, bestScore);
      beta = Math.min(beta, score);
      if (beta <= alpha) break;
    }
    return bestScore;
  }
};
