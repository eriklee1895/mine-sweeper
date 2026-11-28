import { describe, expect, test } from 'bun:test';
import { revealCell, toggleMark } from '../board';
import { createPuzzleBoard, REASONING_PUZZLES } from '../puzzles';
import { findReasoningStep } from '../solver';

describe('Reasoning Dojo handcrafted mini-puzzles', () => {
  test('every puzzle starts in playing state and is 100% deterministically solvable by Reasoning Coach', () => {
    for (const puzzle of REASONING_PUZZLES) {
      let board = createPuzzleBoard(puzzle);
      expect(board.status).toBe('playing');

      let steps = 0;
      const firstStep = findReasoningStep(board, { checkWrongFlags: true });
      expect(firstStep).not.toBeNull();
      // Ensure first deduction matches the intended level for the lesson
      expect(firstStep?.level).toBe(puzzle.level);

      while (board.status === 'playing' && steps < 40) {
        const step = findReasoningStep(board, { checkWrongFlags: true });
        expect(step).not.toBeNull();
        expect(step!.targetCells.length).toBeGreaterThan(0);

        for (const target of step!.targetCells) {
          if (step!.action === 'flag' || step!.action === 'unflag') {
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
    }
  });
});
