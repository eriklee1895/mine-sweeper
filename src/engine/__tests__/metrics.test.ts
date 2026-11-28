import { describe, expect, test } from 'bun:test';
import { populateBoardWithMines } from '../board';
import { compute3BVFromBoard, compute3BVPerSecond, computeIOE } from '../metrics';

describe('3BV and efficiency metrics', () => {
  test('single opening board has 3BV = 1', () => {
    // 4x4 with mine at index 15 -> every non-mine cell is part of or adjacent to the single 0-region
    const board = populateBoardWithMines(4, 4, [15], 0);
    expect(compute3BVFromBoard(board)).toBe(1);
    expect(board.threeBV).toBe(1);
  });

  test('isolated numbers without adjacent zero add to 3BV', () => {
    // 3x3 with mine at center (index 4): every non-mine cell is 1, zero openings = 0 -> 3BV = 8
    const board = populateBoardWithMines(3, 3, [4], 0);
    expect(compute3BVFromBoard(board)).toBe(8);
  });

  test('two disconnected zero regions count as 2 openings', () => {
    // 5x1 strip: [0, 1, *, 1, 0] -> indices 0 and 4 are separate 0-regions covering 1 and 3 respectively
    const board = populateBoardWithMines(5, 1, [2], 0);
    expect(compute3BVFromBoard(board)).toBe(2);
  });

  test('3BV/s and IOE clamp zero denominators safely', () => {
    expect(compute3BVPerSecond(10, 5000)).toBe(2);
    expect(compute3BVPerSecond(10, 0)).toBe(100);
    expect(computeIOE(10, 10)).toBe(1);
    expect(computeIOE(10, 0)).toBe(10);
  });
});
