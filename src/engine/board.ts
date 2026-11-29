import { compute3BV } from './metrics';
import type { BoardState, CellMark, CellState, DraftConflict } from './types';

export function getNeighbors(index: number, cols: number, rows: number): number[] {
  const r = Math.floor(index / cols);
  const c = index % cols;
  const neighbors: number[] = [];

  for (let dr = -1; dr <= 1; dr++) {
    const nr = r + dr;
    if (nr < 0 || nr >= rows) continue;
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nc = c + dc;
      if (nc < 0 || nc >= cols) continue;
      neighbors.push(nr * cols + nc);
    }
  }
  return neighbors;
}

export function getSafeZone(
  firstClickIndex: number,
  cols: number,
  rows: number,
  totalMines: number,
): Set<number> {
  const zone = new Set<number>([firstClickIndex]);
  const neighbors = getNeighbors(firstClickIndex, cols, rows);
  const totalCells = cols * rows;

  if (totalCells - (1 + neighbors.length) >= totalMines) {
    for (const n of neighbors) {
      zone.add(n);
    }
  }
  return zone;
}

export function createEmptyBoard(cols: number, rows: number, totalMines: number): BoardState {
  const total = cols * rows;
  const cells: CellState[] = new Array(total);
  for (let i = 0; i < total; i++) {
    cells[i] = {
      index: i,
      row: Math.floor(i / cols),
      col: i % cols,
      isMine: false,
      adjacentMines: 0,
      revealed: false,
      mark: 'none',
      exploded: false,
      wave: 0,
    };
  }

  return {
    cols,
    rows,
    totalMines,
    cells,
    revealedCount: 0,
    flaggedCount: 0,
    safeCellsTotal: total - totalMines,
    status: 'idle',
    firstClickIndex: null,
    explodedIndex: null,
    lastActionIndex: null,
    degradedFromNoGuess: false,
    threeBV: 0,
  };
}

export function populateBoardWithMines(
  cols: number,
  rows: number,
  mineIndices: Iterable<number>,
  firstClickIndex: number,
  degradedFromNoGuess = false,
): BoardState {
  const total = cols * rows;
  const isMineMask = new Uint8Array(total);
  let mineCount = 0;
  for (const idx of mineIndices) {
    if (idx >= 0 && idx < total && isMineMask[idx] === 0) {
      isMineMask[idx] = 1;
      mineCount++;
    }
  }

  const adjacentCounts = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    if (isMineMask[i] === 1) continue;
    let count = 0;
    const neighbors = getNeighbors(i, cols, rows);
    for (const n of neighbors) {
      if (isMineMask[n] === 1) count++;
    }
    adjacentCounts[i] = count;
  }

  const cells: CellState[] = new Array(total);
  for (let i = 0; i < total; i++) {
    cells[i] = {
      index: i,
      row: Math.floor(i / cols),
      col: i % cols,
      isMine: isMineMask[i] === 1,
      adjacentMines: adjacentCounts[i],
      revealed: false,
      mark: 'none',
      exploded: false,
      wave: 0,
    };
  }

  return {
    cols,
    rows,
    totalMines: mineCount,
    cells,
    revealedCount: 0,
    flaggedCount: 0,
    safeCellsTotal: total - mineCount,
    status: 'playing',
    firstClickIndex,
    explodedIndex: null,
    lastActionIndex: firstClickIndex,
    degradedFromNoGuess,
    threeBV: compute3BV(cols, rows, isMineMask, adjacentCounts),
  };
}

export function cloneBoard(board: BoardState): BoardState {
  return {
    ...board,
    cells: board.cells.map((cell) => ({ ...cell })),
  };
}

export interface RevealOutcome {
  board: BoardState;
  changed: boolean;
  revealedCountDelta: number;
  maxWave: number;
  hitMine: boolean;
  won: boolean;
}

function finalizeWinIfComplete(
  cells: CellState[],
  board: BoardState,
  revealedCount: number,
): {
  won: boolean;
  flaggedCount: number;
} {
  if (revealedCount < board.safeCellsTotal) {
    return { won: false, flaggedCount: board.flaggedCount };
  }
  let flaggedCount = board.flaggedCount;
  for (let i = 0; i < cells.length; i++) {
    if (cells[i].isMine && cells[i].mark !== 'flag') {
      cells[i] = { ...cells[i], mark: 'flag' };
      flaggedCount++;
    }
  }
  return { won: true, flaggedCount };
}

export function revealCell(board: BoardState, index: number): RevealOutcome {
  if (board.status !== 'playing') {
    return { board, changed: false, revealedCountDelta: 0, maxWave: 0, hitMine: false, won: false };
  }
  const target = board.cells[index];
  if (!target || target.revealed || target.mark === 'flag') {
    return { board, changed: false, revealedCountDelta: 0, maxWave: 0, hitMine: false, won: false };
  }

  const nextCells = board.cells.slice();

  if (target.isMine) {
    nextCells[index] = {
      ...target,
      revealed: true,
      exploded: true,
      mark: 'none',
      wave: 0,
    };
    return {
      board: {
        ...board,
        cells: nextCells,
        status: 'lost',
        explodedIndex: index,
        lastActionIndex: index,
      },
      changed: true,
      revealedCountDelta: 0,
      maxWave: 0,
      hitMine: true,
      won: false,
    };
  }

  let revealedCount = board.revealedCount;
  let revealedDelta = 0;
  let maxWave = 0;
  const visited = new Uint8Array(board.cells.length);
  const queue: Array<{ idx: number; wave: number }> = [{ idx: index, wave: 0 }];
  visited[index] = 1;
  let head = 0;

  while (head < queue.length) {
    const { idx, wave } = queue[head++];
    const current = nextCells[idx];
    if (current.revealed || current.mark === 'flag' || current.isMine) {
      continue;
    }

    nextCells[idx] = {
      ...current,
      revealed: true,
      mark: 'none',
      wave,
    };
    revealedCount++;
    revealedDelta++;
    if (wave > maxWave) maxWave = wave;

    if (current.adjacentMines === 0) {
      const neighbors = getNeighbors(idx, board.cols, board.rows);
      for (const n of neighbors) {
        if (
          visited[n] === 0 &&
          !nextCells[n].revealed &&
          nextCells[n].mark !== 'flag' &&
          !nextCells[n].isMine
        ) {
          visited[n] = 1;
          queue.push({ idx: n, wave: wave + 1 });
        }
      }
    }
  }

  const { won, flaggedCount } = finalizeWinIfComplete(nextCells, board, revealedCount);

  return {
    board: {
      ...board,
      cells: nextCells,
      revealedCount,
      flaggedCount,
      status: won ? 'won' : 'playing',
      lastActionIndex: index,
    },
    changed: revealedDelta > 0,
    revealedCountDelta: revealedDelta,
    maxWave,
    hitMine: false,
    won,
  };
}

export function revealAllMinesOnLoss(board: BoardState): BoardState {
  if (board.status !== 'lost') return board;
  const nextCells = board.cells.map((cell) => {
    if (cell.isMine && cell.mark !== 'flag' && !cell.revealed) {
      return { ...cell, revealed: true, wave: 0 };
    }
    return cell;
  });
  return {
    ...board,
    cells: nextCells,
  };
}

export function toggleMark(
  board: BoardState,
  index: number,
  enableQuestionMark: boolean,
): { board: BoardState; changed: boolean; newMark: CellMark } {
  if (board.status !== 'playing') {
    return { board, changed: false, newMark: board.cells[index]?.mark ?? 'none' };
  }
  const target = board.cells[index];
  if (!target || target.revealed) {
    return { board, changed: false, newMark: target?.mark ?? 'none' };
  }

  let nextMark: CellMark;
  if (target.mark === 'none') {
    nextMark = 'flag';
  } else if (target.mark === 'flag') {
    nextMark = enableQuestionMark ? 'question' : 'none';
  } else {
    nextMark = 'none';
  }

  const flaggedDelta = (nextMark === 'flag' ? 1 : 0) - (target.mark === 'flag' ? 1 : 0);

  const nextCells = board.cells.slice();
  nextCells[index] = {
    ...target,
    mark: nextMark,
  };

  return {
    board: {
      ...board,
      cells: nextCells,
      flaggedCount: board.flaggedCount + flaggedDelta,
      lastActionIndex: index,
    },
    changed: true,
    newMark: nextMark,
  };
}

export function chordCell(board: BoardState, index: number): RevealOutcome {
  if (board.status !== 'playing') {
    return { board, changed: false, revealedCountDelta: 0, maxWave: 0, hitMine: false, won: false };
  }
  const center = board.cells[index];
  if (!center?.revealed || center.adjacentMines <= 0) {
    return { board, changed: false, revealedCountDelta: 0, maxWave: 0, hitMine: false, won: false };
  }

  const neighbors = getNeighbors(index, board.cols, board.rows);
  let flaggedNeighbors = 0;
  const toReveal: number[] = [];

  for (const n of neighbors) {
    const cell = board.cells[n];
    if (cell.mark === 'flag') {
      flaggedNeighbors++;
    } else if (!cell.revealed) {
      toReveal.push(n);
    }
  }

  if (flaggedNeighbors !== center.adjacentMines || toReveal.length === 0) {
    return { board, changed: false, revealedCountDelta: 0, maxWave: 0, hitMine: false, won: false };
  }

  const nextCells = board.cells.slice();
  let revealedCount = board.revealedCount;
  let revealedDelta = 0;
  let maxWave = 0;
  let explodedIndex: number | null = null;
  const visited = new Uint8Array(board.cells.length);
  const queue: Array<{ idx: number; wave: number }> = [];

  for (const n of toReveal) {
    const cell = nextCells[n];
    if (cell.isMine) {
      nextCells[n] = {
        ...cell,
        revealed: true,
        exploded: true,
        mark: 'none',
        wave: 0,
      };
      if (explodedIndex === null) {
        explodedIndex = n;
      }
    } else {
      visited[n] = 1;
      queue.push({ idx: n, wave: 1 });
    }
  }

  if (explodedIndex !== null) {
    return {
      board: {
        ...board,
        cells: nextCells,
        status: 'lost',
        explodedIndex,
        lastActionIndex: explodedIndex,
      },
      changed: true,
      revealedCountDelta: 0,
      maxWave: 0,
      hitMine: true,
      won: false,
    };
  }

  let head = 0;
  while (head < queue.length) {
    const { idx, wave } = queue[head++];
    const current = nextCells[idx];
    if (current.revealed || current.mark === 'flag' || current.isMine) {
      continue;
    }

    nextCells[idx] = {
      ...current,
      revealed: true,
      mark: 'none',
      wave,
    };
    revealedCount++;
    revealedDelta++;
    if (wave > maxWave) maxWave = wave;

    if (current.adjacentMines === 0) {
      const adj = getNeighbors(idx, board.cols, board.rows);
      for (const n of adj) {
        if (
          visited[n] === 0 &&
          !nextCells[n].revealed &&
          nextCells[n].mark !== 'flag' &&
          !nextCells[n].isMine
        ) {
          visited[n] = 1;
          queue.push({ idx: n, wave: wave + 1 });
        }
      }
    }
  }

  const { won, flaggedCount } = finalizeWinIfComplete(nextCells, board, revealedCount);

  return {
    board: {
      ...board,
      cells: nextCells,
      revealedCount,
      flaggedCount,
      status: won ? 'won' : 'playing',
      lastActionIndex: index,
    },
    changed: revealedDelta > 0,
    revealedCountDelta: revealedDelta,
    maxWave,
    hitMine: false,
    won,
  };
}

/**
 * Purely checks whether the player's pencil-draft hypotheses contradict any
 * visible revealed number on the board. Strictly NEVER inspects hidden cell.isMine.
 */
export function analyzeDraftConflicts(
  board: BoardState,
  draftMarks: Record<number, 'mine' | 'safe'>,
): DraftConflict[] {
  if (board.status !== 'playing') return [];
  const draftKeys = Object.keys(draftMarks);
  if (draftKeys.length === 0) return [];

  const conflicts: DraftConflict[] = [];

  for (let i = 0; i < board.cells.length; i++) {
    const cell = board.cells[i];
    if (!cell.revealed || cell.adjacentMines <= 0) continue;

    const neighbors = getNeighbors(i, board.cols, board.rows);
    let hasNeighborDraft = false;
    let assumedMines = 0;
    let unmarkedUnknowns = 0;

    for (const n of neighbors) {
      const nb = board.cells[n];
      if (nb.revealed) continue;
      if (nb.mark === 'flag') {
        assumedMines++;
        continue;
      }
      const draft = draftMarks[n];
      if (draft === 'mine') {
        hasNeighborDraft = true;
        assumedMines++;
      } else if (draft === 'safe') {
        hasNeighborDraft = true;
      } else {
        unmarkedUnknowns++;
      }
    }

    if (!hasNeighborDraft) continue;

    const maxPossibleMines = assumedMines + unmarkedUnknowns;
    if (assumedMines > cell.adjacentMines) {
      conflicts.push({
        clueIndex: i,
        clueNumber: cell.adjacentMines,
        kind: 'too-many',
        assumedMines,
        maxPossibleMines,
      });
    } else if (maxPossibleMines < cell.adjacentMines) {
      conflicts.push({
        clueIndex: i,
        clueNumber: cell.adjacentMines,
        kind: 'too-few',
        assumedMines,
        maxPossibleMines,
      });
    }
  }

  return conflicts;
}
