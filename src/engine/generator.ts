import { getNeighbors, getSafeZone, populateBoardWithMines } from './board';
import { verifyBoardSolvableWithoutGuessing } from './solver';
import type { BoardMode, BoardState } from './types';

export interface GenerateBoardParams {
  cols: number;
  rows: number;
  totalMines: number;
  firstClickIndex: number;
  mode: BoardMode;
  timeBudgetMs?: number;
}

export interface GenerateBoardResult {
  mineIndices: number[];
  degradedFromNoGuess: boolean;
  attempts: number;
}

function buildAdjacentCounts(cols: number, rows: number, mineMask: Uint8Array): Uint8Array {
  const total = cols * rows;
  const counts = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    if (mineMask[i] === 1) continue;
    let c = 0;
    const nbs = getNeighbors(i, cols, rows);
    for (let k = 0; k < nbs.length; k++) {
      if (mineMask[nbs[k]] === 1) c++;
    }
    counts[i] = c;
  }
  return counts;
}

function randomMineMask(
  total: number,
  totalMines: number,
  safeZone: Set<number>,
): Uint8Array {
  const candidates: number[] = [];
  for (let i = 0; i < total; i++) {
    if (!safeZone.has(i)) {
      candidates.push(i);
    }
  }

  // Fisher-Yates partial shuffle for exact uniform mine placement
  const targetMines = Math.min(totalMines, candidates.length);
  for (let i = 0; i < targetMines; i++) {
    const j = i + Math.floor(Math.random() * (candidates.length - i));
    const tmp = candidates[i];
    candidates[i] = candidates[j];
    candidates[j] = tmp;
  }

  const mask = new Uint8Array(total);
  for (let i = 0; i < targetMines; i++) {
    mask[candidates[i]] = 1;
  }
  return mask;
}

function maskToIndices(mask: Uint8Array): number[] {
  const indices: number[] = [];
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] === 1) indices.push(i);
  }
  return indices;
}

export function generateMineLayout(params: GenerateBoardParams): GenerateBoardResult {
  const { cols, rows, totalMines, firstClickIndex, mode, timeBudgetMs = 2500 } = params;
  const total = cols * rows;
  const safeZone = getSafeZone(firstClickIndex, cols, rows, totalMines);

  if (mode === 'classic') {
    const mask = randomMineMask(total, totalMines, safeZone);
    return {
      mineIndices: maskToIndices(mask),
      degradedFromNoGuess: false,
      attempts: 1,
    };
  }

  const startTime = performance.now();
  let attempts = 0;
  let fallbackMask: Uint8Array | null = null;
  const maxLocalTweaks = total >= 256 ? 12 : 4;

  while (performance.now() - startTime < timeBudgetMs) {
    attempts++;
    const mask = randomMineMask(total, totalMines, safeZone);
    if (!fallbackMask) fallbackMask = mask.slice();

    let counts = buildAdjacentCounts(cols, rows, mask);
    let check = verifyBoardSolvableWithoutGuessing(
      cols,
      rows,
      mask,
      counts,
      totalMines,
      firstClickIndex,
    );

    if (check.solved) {
      return {
        mineIndices: maskToIndices(mask),
        degradedFromNoGuess: false,
        attempts,
      };
    }

    // Bounded local mine relocation to untangle frontier guesses on large boards
    for (
      let tweak = 0;
      tweak < maxLocalTweaks && performance.now() - startTime < timeBudgetMs;
      tweak++
    ) {
      const frontierMines = check.stalledFrontier.filter((idx) => mask[idx] === 1);
      const outsideSafes = check.unexploredOutside.filter(
        (idx) => mask[idx] === 0 && !safeZone.has(idx),
      );
      const frontierSafes = check.stalledFrontier.filter(
        (idx) => mask[idx] === 0 && !safeZone.has(idx),
      );
      const outsideMines = check.unexploredOutside.filter((idx) => mask[idx] === 1);

      let swapped = false;
      if (frontierMines.length > 0 && outsideSafes.length > 0 && Math.random() < 0.7) {
        const from = frontierMines[Math.floor(Math.random() * frontierMines.length)];
        const to = outsideSafes[Math.floor(Math.random() * outsideSafes.length)];
        mask[from] = 0;
        mask[to] = 1;
        swapped = true;
      } else if (frontierSafes.length > 0 && outsideMines.length > 0) {
        const from = outsideMines[Math.floor(Math.random() * outsideMines.length)];
        const to = frontierSafes[Math.floor(Math.random() * frontierSafes.length)];
        mask[from] = 0;
        mask[to] = 1;
        swapped = true;
      }

      if (!swapped) break;

      counts = buildAdjacentCounts(cols, rows, mask);
      check = verifyBoardSolvableWithoutGuessing(
        cols,
        rows,
        mask,
        counts,
        totalMines,
        firstClickIndex,
      );

      if (check.solved) {
        return {
          mineIndices: maskToIndices(mask),
          degradedFromNoGuess: false,
          attempts,
        };
      }
    }
  }

  const finalMask = fallbackMask ?? randomMineMask(total, totalMines, safeZone);
  return {
    mineIndices: maskToIndices(finalMask),
    degradedFromNoGuess: true,
    attempts,
  };
}

export function generateBoardState(params: GenerateBoardParams): BoardState {
  const layout = generateMineLayout(params);
  return populateBoardWithMines(
    params.cols,
    params.rows,
    layout.mineIndices,
    params.firstClickIndex,
    layout.degradedFromNoGuess,
  );
}
