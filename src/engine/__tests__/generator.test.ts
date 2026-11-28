import { describe, expect, test } from 'bun:test';
import { getSafeZone, populateBoardWithMines } from '../board';
import { generateMineLayout } from '../generator';
import { DIFFICULTY_PRESETS } from '../presets';
import { verifyBoardSolvableWithoutGuessing } from '../solver';

function assertStrictlySolvable(
  cols: number,
  rows: number,
  mines: number,
  firstClickIndex: number,
  mineIndices: number[],
) {
  expect(mineIndices.length).toBe(mines);
  const safeZone = getSafeZone(firstClickIndex, cols, rows, mines);
  for (const idx of mineIndices) {
    expect(safeZone.has(idx)).toBe(false);
  }

  const board = populateBoardWithMines(cols, rows, mineIndices, firstClickIndex);
  const mineMask = new Uint8Array(cols * rows);
  const adjCounts = new Uint8Array(cols * rows);
  for (let i = 0; i < board.cells.length; i++) {
    mineMask[i] = board.cells[i].isMine ? 1 : 0;
    adjCounts[i] = board.cells[i].adjacentMines;
  }

  const check = verifyBoardSolvableWithoutGuessing(
    cols,
    rows,
    mineMask,
    adjCounts,
    mines,
    firstClickIndex,
  );
  expect(check.solved).toBe(true);
}

describe('No-Guess board generator stress tests', () => {
  test('Starter (6x6 / 5 mines): 40/40 boards strictly solvable without guessing', () => {
    const p = DIFFICULTY_PRESETS.starter;
    for (let i = 0; i < 40; i++) {
      const firstClick = Math.floor(Math.random() * (p.cols * p.rows));
      const res = generateMineLayout({
        cols: p.cols,
        rows: p.rows,
        totalMines: p.mines,
        firstClickIndex: firstClick,
        mode: 'no-guess',
        timeBudgetMs: 1500,
      });
      expect(res.degradedFromNoGuess).toBe(false);
      assertStrictlySolvable(p.cols, p.rows, p.mines, firstClick, res.mineIndices);
    }
  });

  test('Beginner (9x9 / 10 mines): 25/25 boards strictly solvable without guessing', () => {
    const p = DIFFICULTY_PRESETS.beginner;
    for (let i = 0; i < 25; i++) {
      const firstClick = Math.floor(Math.random() * (p.cols * p.rows));
      const res = generateMineLayout({
        cols: p.cols,
        rows: p.rows,
        totalMines: p.mines,
        firstClickIndex: firstClick,
        mode: 'no-guess',
        timeBudgetMs: 1500,
      });
      expect(res.degradedFromNoGuess).toBe(false);
      assertStrictlySolvable(p.cols, p.rows, p.mines, firstClick, res.mineIndices);
    }
  });

  test('Intermediate (16x16 / 40 mines): 12/12 boards strictly solvable without guessing', () => {
    const p = DIFFICULTY_PRESETS.intermediate;
    for (let i = 0; i < 12; i++) {
      const firstClick = Math.floor((p.rows / 2) * p.cols + p.cols / 2);
      const res = generateMineLayout({
        cols: p.cols,
        rows: p.rows,
        totalMines: p.mines,
        firstClickIndex: firstClick,
        mode: 'no-guess',
        timeBudgetMs: 2500,
      });
      expect(res.degradedFromNoGuess).toBe(false);
      assertStrictlySolvable(p.cols, p.rows, p.mines, firstClick, res.mineIndices);
    }
  });

  test('Expert (30x16 / 99 mines): generates strictly solvable No-Guess boards within budget', () => {
    const p = DIFFICULTY_PRESETS.expert;
    let solvedCount = 0;
    for (let i = 0; i < 4; i++) {
      const firstClick = 8 * p.cols + 15;
      const res = generateMineLayout({
        cols: p.cols,
        rows: p.rows,
        totalMines: p.mines,
        firstClickIndex: firstClick,
        mode: 'no-guess',
        timeBudgetMs: 2500,
      });
      if (!res.degradedFromNoGuess) {
        solvedCount++;
        assertStrictlySolvable(p.cols, p.rows, p.mines, firstClick, res.mineIndices);
      }
    }
    expect(solvedCount).toBeGreaterThanOrEqual(3);
  });
});
