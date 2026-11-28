import { populateBoardWithMines, toggleMark } from './board';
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

export const REASONING_PUZZLES: PuzzleDefinition[] = [
  {
    id: 'dojo-01-corner-one',
    order: 1,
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
    id: 'dojo-04-classic-1-2',
    order: 4,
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
    order: 5,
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
    order: 6,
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
    id: 'dojo-07-global-count',
    order: 7,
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
    order: 8,
    title: '小侦探综合试炼',
    skillBadge: '综合推理',
    level: 'L2',
    goalSummary: '把学过的「数满必雷」「标满安全」和「对比减法」串起来，一口气拿下整盘！',
    cols: 6,
    rows: 5,
    // Row 0 hidden: (0,0)=safe, (0,1)=mine, (0,2)=mine, (0,3)=safe, (0,4)=mine, (0,5)=safe
    // Row 1 revealed: (1,0)=1, (1,1)=2, (1,2)=2, (1,3)=2, (1,4)=1, (1,5)=1
    // Wait: (1,0)=1 sees {0,1}, (1,1)=2 sees {0,1,2} -> 1-2 deduces (0,2)=mine!
    // Then (1,4)=1 sees {3,4,5}, (1,5)=1 sees {4,5} -> 1-1 deduces (0,3)=safe!
    // Then cascading L1 reveals (0,0), (0,5) and flags (0,1), (0,4) -> 100% pure logic chain!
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
