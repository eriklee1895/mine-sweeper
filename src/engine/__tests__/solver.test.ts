import { describe, expect, test } from 'bun:test';
import { populateBoardWithMines, revealCell, toggleMark } from '../board';
import { findReasoningStep } from '../solver';

describe('4-tier deterministic reasoning solver', () => {
  test('L1 all-mines: detects exact remaining unknown count equals remaining mines', () => {
    // 3x3 with mines at (0,0)=0 and (2,0)=6.
    // Reveal (0,1)=1 (adj=1, only unknown neighbor is 0) while leaving bottom row unrevealed so game is still playing.
    const board = populateBoardWithMines(3, 3, [0, 6], 4);
    for (const idx of [1, 2, 3, 4, 5]) {
      board.cells[idx].revealed = true;
    }
    board.revealedCount = 5;

    const step = findReasoningStep(board);
    expect(step).not.toBeNull();
    expect(step?.level).toBe('L1');
    expect(step?.technique).toBe('all-mines');
    expect(step?.action).toBe('flag');
    expect(step?.targetCells).toEqual([0]);
    expect(step?.spotlightBadge).toBe('探照灯指路');
    expect(step?.spotlightPrompt).not.toContain('必是雷');
    expect(step?.spotlightPrompt).not.toContain('安全');
    expect(step?.guideSteps.length).toBe(3);
  });

  test('L1 all-safe: detects satisfied clue cell and recommends revealing remaining unknowns', () => {
    // 3x3 with mine at index 0. Reveal (1,1)=index 4, flag index 0 -> remaining 7 neighbors of 4 are all safe.
    let board = populateBoardWithMines(3, 3, [0], 4);
    board = revealCell(board, 4).board;
    board = toggleMark(board, 0, false).board;

    const step = findReasoningStep(board);
    expect(step).not.toBeNull();
    expect(step?.level).toBe('L1');
    expect(step?.technique).toBe('all-safe');
    expect(step?.action).toBe('reveal');
    expect(step?.targetCells.length).toBe(7);
  });

  test('L0 wrong-flag: gently detects a misplaced flag before other deductions', () => {
    let board = populateBoardWithMines(3, 3, [0], 4);
    board = revealCell(board, 4).board;
    board = toggleMark(board, 1, false).board; // Wrong flag on safe cell

    const step = findReasoningStep(board, { checkWrongFlags: true });
    expect(step).not.toBeNull();
    expect(step?.level).toBe('L0');
    expect(step?.technique).toBe('wrong-flag');
    expect(step?.action).toBe('unflag');
    expect(step?.targetCells).toEqual([1]);
  });

  test('L2 subset-diff (classic 1-2 pattern): deduces mine in exclusive cell with two colored clues', () => {
    // 3x2 board (cols=3, rows=2):
    // Row 0 (unknown): [0(safe), 1(mine), 2(mine)] -> actually make classic 1-2:
    // Row 0 (unknown): [0(safe), 1(mine), 2(mine)] -> wait:
    // Let Row 0 be unknown: col 0 safe, col 1 safe, col 2 mine?
    // For 1-2 on wall:
    // Row 0 (unknown): [0: safe, 1: mine, 2: mine]? Then (1,0)=1, (1,1)=2!
    // Wait: (1,0) sees {0,1} -> 1 mine. (1,1) sees {0,1,2} -> 2 mines!
    // Subtracting {0,1} (1 mine) from {0,1,2} (2 mines) => cell 2 MUST be a mine!
    const board = populateBoardWithMines(3, 2, [1, 2], 3);
    // Manually reveal row 1: indices 3 (adj=1), 4 (adj=2), 5 (adj=2) -> only reveal 3 and 4!
    board.cells[3].revealed = true;
    board.cells[4].revealed = true;
    board.cells[5].revealed = true;
    board.revealedCount = 3;
    // Wait: cell 5 (col 2, row 1) sees {1,2} which has 2 mines and 2 unknowns -> that would trigger L1!
    // So keep cell 5 hidden? No, if cell 5 is hidden, (1,1)=4 sees {0,1,2,5}.
    // Use 3x2 with row 1 fully revealed on a 4-col wall? Easier: 3x2 with ONLY col 0 and col 1 revealed in row 1,
    // and make col 2 row 1 revealed ONLY if it doesn't trigger L1 -> use 4x2:
    // Row 0 (unknown): [0:safe, 1:mine, 2:mine, 3:safe]
    // Row 1 (revealed): [4(1), 5(2), 6(2), 7(1)] -> wait:
    // (1,0)=4 sees {0,1} (1 mine). (1,1)=5 sees {0,1,2} (2 mines).
    // (1,2)=6 sees {1,2,3} (2 mines). (1,3)=7 sees {2,3} (1 mine).
    // None of them satisfy L1 (1/2, 2/3, 2/3, 1/2)!
    const b = populateBoardWithMines(4, 2, [1, 2], 4);
    for (const idx of [4, 5, 6, 7]) {
      b.cells[idx].revealed = true;
    }
    b.revealedCount = 4;

    const step = findReasoningStep(b);
    expect(step).not.toBeNull();
    if (!step) throw new Error('Expected an L2 subset-diff step');
    expect(step.level).toBe('L2');
    expect(step.technique).toBe('subset-diff');
    expect(step.spotlightBadge).toBe('黄金搭档');
    expect(step.spotlightPrompt).not.toContain('必是雷');
    expect(step.spotlightPrompt).not.toContain('安全');
    expect(step.primaryClueCells.length).toBe(1);
    expect(step.secondaryClueCells.length).toBe(1);
    expect(step.sharedCells.length).toBeGreaterThan(0);
    // Either cell 2 or cell 1 is deduced as a mine via subset-diff!
    expect(step.action).toBe('flag');
    expect([1, 2]).toContain(step.targetCells[0]);
  });

  test('L3 global-count: deduces outside cells are safe when remaining mines are zero', () => {
    let board = populateBoardWithMines(4, 2, [0], 7);
    board = revealCell(board, 7).board;
    board = toggleMark(board, 0, false).board;
    // Flagged all 1 mine, hide cell 4 manually to simulate non-frontier safe cell with 0 mines left
    const b2 = populateBoardWithMines(4, 2, [0], 7);
    b2.cells[7].revealed = true;
    b2.revealedCount = 1;
    const flagged = toggleMark(b2, 0, false).board;

    const step = findReasoningStep(flagged);
    expect(step).not.toBeNull();
    expect(step?.level).toBe('L3');
    expect(step?.technique).toBe('global-count');
    expect(step?.spotlightBadge).toBe('全局望远镜');
    expect(step?.action).toBe('reveal');
  });
});
