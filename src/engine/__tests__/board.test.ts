import { describe, expect, test } from 'bun:test';
import {
  analyzeDraftConflicts,
  chordCell,
  cloneBoard,
  getSafeZone,
  populateBoardWithMines,
  revealAllMinesOnLoss,
  revealCell,
  toggleMark,
} from '../board';

describe('board state machine', () => {
  test('first-click safe zone covers 3x3 when space allows and degrades gracefully when dense', () => {
    const zoneCenter = getSafeZone(14, 6, 6, 5); // row 2, col 2
    expect(zoneCenter.size).toBe(9);
    expect(zoneCenter.has(14)).toBe(true);

    const zoneCorner = getSafeZone(0, 6, 6, 5);
    expect(zoneCorner.size).toBe(4);
    expect(zoneCorner.has(0)).toBe(true);

    const denseZone = getSafeZone(14, 6, 6, 30);
    expect(denseZone.size).toBe(1);
    expect(denseZone.has(14)).toBe(true);
  });

  test('flood-fill reveals connected zero region with ripple waves and wins when complete', () => {
    // 4x4 board with single mine at bottom-right (index 15)
    const board = populateBoardWithMines(4, 4, [15], 0);
    const res = revealCell(board, 0);

    expect(res.changed).toBe(true);
    expect(res.hitMine).toBe(false);
    expect(res.won).toBe(true);
    expect(res.board.status).toBe('won');
    expect(res.board.revealedCount).toBe(15);
    expect(res.maxWave).toBeGreaterThan(0);
    // Auto-flags last mine upon winning
    expect(res.board.cells[15].mark).toBe('flag');
  });

  test('flagging protects cell from reveal and toggles cleanly with/without question mark', () => {
    const board = populateBoardWithMines(4, 4, [15], 0);

    const f1 = toggleMark(board, 15, false);
    expect(f1.newMark).toBe('flag');
    expect(f1.board.flaggedCount).toBe(1);

    const blockedReveal = revealCell(f1.board, 15);
    expect(blockedReveal.changed).toBe(false);

    const f2 = toggleMark(f1.board, 15, false);
    expect(f2.newMark).toBe('none');
    expect(f2.board.flaggedCount).toBe(0);

    const q1 = toggleMark(board, 15, true);
    const q2 = toggleMark(q1.board, 15, true);
    expect(q2.newMark).toBe('question');
    expect(q2.board.flaggedCount).toBe(0);
    const q3 = toggleMark(q2.board, 15, true);
    expect(q3.newMark).toBe('none');
  });

  test('chording opens remaining safe neighbors when adjacent flags match number', () => {
    // 3x3 board with mine at (0,0) -> index 0
    // Center (1,1) -> index 4 has adjacentMines = 1
    let board = populateBoardWithMines(3, 3, [0], 8);
    board = revealCell(board, 4).board;
    expect(board.cells[4].adjacentMines).toBe(1);

    // Chording before flagging does nothing
    const premature = chordCell(board, 4);
    expect(premature.changed).toBe(false);

    board = toggleMark(board, 0, false).board;
    const chorded = chordCell(board, 4);
    expect(chorded.changed).toBe(true);
    expect(chorded.hitMine).toBe(false);
    expect(chorded.won).toBe(true);
    expect(chorded.board.revealedCount).toBe(8);
  });

  test('hitting a mine preserves hidden mines until revealAllMinesOnLoss so undo stays leak-free', () => {
    const board = populateBoardWithMines(4, 4, [0, 15], 5);
    const snapshot = cloneBoard(board);
    const hit = revealCell(board, 0);

    expect(hit.hitMine).toBe(true);
    expect(hit.board.status).toBe('lost');
    expect(hit.board.cells[0].exploded).toBe(true);
    // Second mine remains hidden until explicitly revealed
    expect(hit.board.cells[15].revealed).toBe(false);

    const exposed = revealAllMinesOnLoss(hit.board);
    expect(exposed.cells[15].revealed).toBe(true);

    // Snapshot remains pristine for undo
    expect(snapshot.status).toBe('playing');
    expect(snapshot.cells[0].revealed).toBe(false);
    expect(snapshot.cells[0].exploded).toBe(false);
  });

  test('analyzeDraftConflicts detects too-many and too-few hypothesis contradictions strictly from visible clues', () => {
    // 3x3 board with 2 mines at (0,0)=0 and (0,1)=1. Reveal center (1,1)=4 (adj=2).
    const board = populateBoardWithMines(3, 3, [0, 1], 4);
    board.cells[4].revealed = true;
    board.revealedCount = 1;

    // Consistent draft: 2 draft mines -> zero conflicts (even if placed on non-mine cells! Zero peeking!)
    expect(analyzeDraftConflicts(board, { 6: 'mine', 7: 'mine' })).toEqual([]);

    // Too many mines around 2: 3 draft mines -> too-many conflict on cell 4
    const tooMany = analyzeDraftConflicts(board, { 0: 'mine', 1: 'mine', 2: 'mine' });
    expect(tooMany.length).toBe(1);
    expect(tooMany[0].clueIndex).toBe(4);
    expect(tooMany[0].kind).toBe('too-many');

    // Too few possible mines around 2: 7 neighbors marked draft-safe leaving only 1 unmarked cell (< 2)
    const tooFew = analyzeDraftConflicts(board, {
      0: 'safe',
      1: 'safe',
      2: 'safe',
      3: 'safe',
      5: 'safe',
      6: 'safe',
      7: 'safe',
    });
    expect(tooFew.length).toBe(1);
    expect(tooFew[0].clueIndex).toBe(4);
    expect(tooFew[0].kind).toBe('too-few');
  });
});
