import { populateBoardWithMines, revealCell, toggleMark } from './board';
import { generateMineLayout } from './generator';
import { findReasoningStep } from './solver';
import type { BoardState, PuzzleDefinition } from './types';

function rc(row: number, col: number, cols: number): number {
  return row * cols + col;
}

function allExcept(cols: number, rows: number, hiddenCoords: Array<[number, number]>): number[] {
  const hidden = new Set(hiddenCoords.map(([r, c]) => rc(r, c, cols)));
  const revealed: number[] = [];
  for (let i = 0; i < cols * rows; i++) {
    if (!hidden.has(i)) revealed.push(i);
  }
  return revealed;
}

export const RANDOM_ENDGAME_ID = '__random_endgame__';

export const REASONING_PUZZLES: PuzzleDefinition[] = [
  // Belt 1: 入门段 · 基础直觉 (L1)
  {
    id: 'dojo-01-corner-one',
    order: 1,
    belt: 'starter',
    title: '拐角里的 1',
    skillBadge: '数满必雷',
    level: 'L1',
    goalSummary: '观察角落里只剩 1 个未知邻居的数字，插好红旗再打开安全格！',
    cols: 5,
    rows: 5,
    mines: [rc(0, 0, 5), rc(0, 4, 5)],
    initialRevealed: allExcept(5, 5, [
      [0, 0],
      [0, 2],
      [0, 4],
    ]),
  },
  {
    id: 'dojo-02-flags-ready',
    order: 2,
    belt: 'starter',
    title: '红旗凑齐啦',
    skillBadge: '标满安全',
    level: 'L1',
    goalSummary: '小红旗已经帮我们标好了雷，看看哪些数字已经满足条件，大胆翻开安全格吧！',
    cols: 5,
    rows: 5,
    mines: [rc(0, 1, 5), rc(1, 3, 5)],
    initialRevealed: allExcept(5, 5, [
      [0, 0],
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
      [1, 3],
      [1, 4],
    ]),
    initialFlags: [rc(0, 1, 5), rc(1, 3, 5)],
  },
  {
    id: 'dojo-03-chain-reaction',
    order: 3,
    belt: 'starter',
    title: '一步一步连锁推',
    skillBadge: '数满 + 标满',
    level: 'L1',
    goalSummary: '先用「数满必雷」插好一面旗，再用「标满安全」打开突破口，一路连锁推通！',
    cols: 5,
    rows: 5,
    mines: [rc(0, 0, 5), rc(0, 3, 5)],
    initialRevealed: allExcept(5, 5, [
      [0, 0],
      [0, 2],
      [0, 3],
      [0, 4],
    ]),
  },
  {
    id: 'dojo-04-corner-three',
    order: 4,
    belt: 'starter',
    title: '一排 3 颗雷',
    skillBadge: '多雷数满',
    level: 'L1',
    goalSummary: '找到数字 3！数一数它周围只剩几个未翻开格子，一口气锁定 3 颗雷！',
    cols: 5,
    rows: 5,
    mines: [rc(0, 0, 5), rc(0, 1, 5), rc(0, 2, 5)],
    initialRevealed: allExcept(5, 5, [
      [0, 0],
      [0, 1],
      [0, 2],
      [0, 3],
    ]),
  },

  // Belt 2: 进阶段 · 减法定律 (L2)
  {
    id: 'dojo-04-classic-1-2',
    order: 5,
    belt: 'intermediate',
    title: '经典的 1-2 定律',
    skillBadge: '对比减法',
    level: 'L2',
    goalSummary: '单看一个数字推不出来啦！试着把相邻的 1 和 2 放在一起做减法。',
    cols: 4,
    rows: 4,
    mines: [rc(0, 1, 4), rc(0, 2, 4)],
    initialRevealed: allExcept(4, 4, [
      [0, 0],
      [0, 1],
      [0, 2],
      [0, 3],
    ]),
  },
  {
    id: 'dojo-05-classic-1-1',
    order: 6,
    belt: 'intermediate',
    title: '经典的 1-1 墙角定律',
    skillBadge: '对比减法',
    level: 'L2',
    goalSummary: '墙角的 1 和旁边的 1 共用两个格子，多出来的那 1 格一定安全！',
    cols: 4,
    rows: 4,
    mines: [rc(0, 0, 4), rc(0, 3, 4)],
    initialRevealed: allExcept(4, 4, [
      [0, 0],
      [0, 1],
      [0, 2],
      [0, 3],
    ]),
  },
  {
    id: 'dojo-06-pattern-1-2-1',
    order: 7,
    belt: 'intermediate',
    title: '1-2-1 夹击妙招',
    skillBadge: '对比减法',
    level: 'L2',
    goalSummary: '扫雷里最有名的 1-2-1 阵型！看看左右两个 1 是怎么把两颗雷夹出来的。',
    cols: 3,
    rows: 4,
    mines: [rc(0, 0, 3), rc(0, 2, 3)],
    initialRevealed: allExcept(3, 4, [
      [0, 0],
      [0, 1],
      [0, 2],
    ]),
  },
  {
    id: 'dojo-08-wall-1-2-3-2-1',
    order: 8,
    belt: 'intermediate',
    title: '2-3 变身 1-2',
    skillBadge: '化简减法',
    level: 'L2',
    goalSummary:
      '看到 2 和 3 别害怕！先把旁边已插好的小红旗减掉，它们就会变成你刚学会的 1-2 定律！',
    cols: 4,
    rows: 4,
    mines: [rc(0, 1, 4), rc(0, 2, 4), rc(2, 0, 4)],
    initialRevealed: allExcept(4, 4, [
      [0, 0],
      [0, 1],
      [0, 2],
      [0, 3],
      [2, 0],
    ]),
    initialFlags: [rc(2, 0, 4)],
  },

  // Belt 3: 高手段 · 全局与综合思维 (L3 / 综合)
  {
    id: 'dojo-07-global-count',
    order: 9,
    belt: 'master',
    title: '抬头看剩余雷数',
    skillBadge: '全局数雷',
    level: 'L3',
    goalSummary: '被红旗围住的角落没有任何数字提示！抬头看看顶部的剩余雷数，用总数算账过关！',
    cols: 5,
    rows: 5,
    mines: [rc(0, 2, 5), rc(1, 2, 5), rc(1, 3, 5), rc(1, 4, 5)],
    initialRevealed: allExcept(5, 5, [
      [0, 2],
      [0, 3],
      [0, 4],
      [1, 2],
      [1, 3],
      [1, 4],
    ]),
    initialFlags: [rc(0, 2, 5), rc(1, 2, 5), rc(1, 3, 5), rc(1, 4, 5)],
  },
  {
    id: 'dojo-08-coupled-challenge',
    order: 10,
    belt: 'master',
    title: '小侦探终极试炼',
    skillBadge: '综合推理',
    level: 'L2',
    goalSummary: '把学过的「数满必雷」「标满安全」和「对比减法」串起来，一口气拿下整盘！',
    cols: 6,
    rows: 5,
    mines: [rc(0, 1, 6), rc(0, 2, 6), rc(0, 4, 6)],
    initialRevealed: allExcept(6, 5, [
      [0, 0],
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
      [0, 5],
    ]),
  },
];

export function createPuzzleBoard(puzzle: PuzzleDefinition): BoardState {
  let board = populateBoardWithMines(
    puzzle.cols,
    puzzle.rows,
    puzzle.mines,
    puzzle.initialRevealed[0] ?? 0,
    false,
  );

  const nextCells = board.cells.slice();
  let revealedCount = 0;
  for (const idx of puzzle.initialRevealed) {
    if (!nextCells[idx].isMine) {
      nextCells[idx] = { ...nextCells[idx], revealed: true, wave: 0 };
      revealedCount++;
    }
  }
  board = {
    ...board,
    cells: nextCells,
    revealedCount,
    status: 'playing',
    lastActionIndex: null,
  };

  if (puzzle.initialFlags) {
    for (const flagIdx of puzzle.initialFlags) {
      board = toggleMark(board, flagIdx, false).board;
    }
  }

  return board;
}

export interface RandomEndgameResult {
  board: BoardState;
  skillBadge: string;
  safeCellsLeft: number;
}

/**
 * Generates an instant, 100% deterministically solvable 30-second endgame puzzle
 * by fast-forwarding a certified No-Guess 8x8 board until only a crisp endgame frontier remains.
 * Prefers snapshots whose next logical move is L2/L3 for richer reasoning practice.
 */
export function generateRandomEndgameBoard(): RandomEndgameResult {
  const cols = 8;
  const rows = 8;
  const totalMines = 12;

  let bestCandidate: RandomEndgameResult | null = null;
  let bestScore = -1;

  for (let seedAttempt = 0; seedAttempt < 6; seedAttempt++) {
    const firstClick = Math.floor(Math.random() * (cols * rows));
    const layout = generateMineLayout({
      cols,
      rows,
      totalMines,
      firstClickIndex: firstClick,
      mode: 'no-guess',
      timeBudgetMs: 250,
    });
    if (layout.degradedFromNoGuess) continue;

    let board = populateBoardWithMines(cols, rows, layout.mineIndices, firstClick, false);
    board = revealCell(board, firstClick).board;

    let guard = 0;
    while (board.status === 'playing' && guard < 80) {
      const safeLeft = board.safeCellsTotal - board.revealedCount;
      const step = findReasoningStep(board, { checkWrongFlags: false });
      if (!step) break;

      if (safeLeft >= 3 && safeLeft <= 10) {
        const tierScore = step.level === 'L3' ? 30 : step.level === 'L2' ? 20 : 10;
        const sizeSweetSpot = safeLeft >= 4 && safeLeft <= 7 ? 5 : 0;
        const score = tierScore + sizeSweetSpot;
        if (score > bestScore) {
          bestScore = score;
          // Zero out ripple waves so initial render looks settled
          const settledCells = board.cells.map((c) => ({ ...c, wave: 0 }));
          bestCandidate = {
            board: { ...board, cells: settledCells, lastActionIndex: null },
            skillBadge: step.techniqueLabel,
            safeCellsLeft: safeLeft,
          };
          if (tierScore >= 20 && sizeSweetSpot > 0) {
            return bestCandidate;
          }
        }
      }

      if (safeLeft <= 3) break;

      // Advance one logical step
      for (const target of step.targetCells) {
        if (step.action === 'flag') {
          board = toggleMark(board, target, false).board;
        } else {
          board = revealCell(board, target).board;
        }
        if (board.status !== 'playing') break;
      }
      guard++;
    }
  }

  if (bestCandidate) return bestCandidate;

  // Deterministic fallback if all random seeds solved in a single opening
  const fallback = REASONING_PUZZLES[REASONING_PUZZLES.length - 1];
  const fallbackBoard = createPuzzleBoard(fallback);
  return {
    board: fallbackBoard,
    skillBadge: fallback.skillBadge,
    safeCellsLeft: fallbackBoard.safeCellsTotal - fallbackBoard.revealedCount,
  };
}
