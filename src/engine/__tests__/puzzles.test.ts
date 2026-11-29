import { describe, expect, test } from 'bun:test';
import { revealCell, toggleMark } from '../board';
import { createPuzzleBoard, generateRandomEndgameBoard, REASONING_PUZZLES } from '../puzzles';
import { findReasoningStep } from '../solver';

function solveDeterministically(initialBoard: ReturnType<typeof createPuzzleBoard>) {
  let board = initialBoard;
  let steps = 0;

  while (board.status === 'playing' && steps < 50) {
    const step = findReasoningStep(board, { checkWrongFlags: true });
    expect(step).not.toBeNull();
    if (!step) throw new Error('Expected a deterministic reasoning step');
    expect(step.targetCells.length).toBeGreaterThan(0);

    for (const target of step.targetCells) {
      if (step.action === 'flag' || step.action === 'unflag') {
        board = toggleMark(board, target, false).board;
      } else {
        const res = revealCell(board, target);
        expect(res.hitMine).toBe(false);
        board = res.board;
      }
      if (board.status !== 'playing') break;
    }
    steps++;
  }

  expect(board.status).toBe('won');
  return steps;
}

describe('Reasoning Dojo handcrafted mini-puzzles', () => {
  test('all 10 curated puzzles start playing, match intended lesson tier, and solve 100% deterministically', () => {
    expect(REASONING_PUZZLES.length).toBe(10);
    for (const puzzle of REASONING_PUZZLES) {
      const board = createPuzzleBoard(puzzle);
      expect(board.status).toBe('playing');

      const firstStep = findReasoningStep(board, { checkWrongFlags: true });
      expect(firstStep).not.toBeNull();
      expect(firstStep?.level).toBe(puzzle.level);

      solveDeterministically(board);
    }
  });

  test('random 30-second endgame generator always yields crisp, 100% solvable endgames', () => {
    for (let i = 0; i < 8; i++) {
      const endgame = generateRandomEndgameBoard();
      expect(endgame.board.status).toBe('playing');
      expect(endgame.safeCellsLeft).toBeGreaterThanOrEqual(2);
      expect(endgame.safeCellsLeft).toBeLessThanOrEqual(12);
      solveDeterministically(endgame.board);
    }
  });
});
