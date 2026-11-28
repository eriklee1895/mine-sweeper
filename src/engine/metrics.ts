import type { BoardState } from './types';

export function compute3BV(
  cols: number,
  rows: number,
  isMineMask: Uint8Array,
  adjacentCounts: Uint8Array,
): number {
  const total = cols * rows;
  const covered = new Uint8Array(total);
  let regions = 0;

  for (let i = 0; i < total; i++) {
    if (isMineMask[i] === 1 || adjacentCounts[i] !== 0 || covered[i] === 1) {
      continue;
    }
    regions++;
    const queue: number[] = [i];
    covered[i] = 1;
    let head = 0;

    while (head < queue.length) {
      const current = queue[head++];
      const r = Math.floor(current / cols);
      const c = current % cols;

      for (let dr = -1; dr <= 1; dr++) {
        const nr = r + dr;
        if (nr < 0 || nr >= rows) continue;
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nc = c + dc;
          if (nc < 0 || nc >= cols) continue;
          const next = nr * cols + nc;
          if (isMineMask[next] === 1 || covered[next] === 1) continue;
          covered[next] = 1;
          if (adjacentCounts[next] === 0) {
            queue.push(next);
          }
        }
      }
    }
  }

  let isolatedNumbers = 0;
  for (let i = 0; i < total; i++) {
    if (isMineMask[i] === 0 && covered[i] === 0) {
      isolatedNumbers++;
    }
  }

  return regions + isolatedNumbers;
}

export function compute3BVFromBoard(board: BoardState): number {
  const total = board.cols * board.rows;
  const isMineMask = new Uint8Array(total);
  const adjacentCounts = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    const cell = board.cells[i];
    isMineMask[i] = cell.isMine ? 1 : 0;
    adjacentCounts[i] = cell.adjacentMines;
  }
  return compute3BV(board.cols, board.rows, isMineMask, adjacentCounts);
}

export function compute3BVPerSecond(threeBV: number, elapsedMs: number): number {
  const seconds = Math.max(elapsedMs / 1000, 0.1);
  return Number((threeBV / seconds).toFixed(2));
}

export function computeIOE(threeBV: number, effectiveClicks: number): number {
  if (threeBV <= 0) return 0;
  return Number((threeBV / Math.max(effectiveClicks, 1)).toFixed(2));
}
