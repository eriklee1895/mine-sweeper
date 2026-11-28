import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { getNeighbors } from '../../engine/board';
import { useGameStore } from '../../state/useGameStore';
import { CellTile, type CellHintRole } from './CellTile';

interface BoardGridProps {
  cellSize: number;
  focusedIndex: number | null;
  onChangeFocusedIndex: (idx: number | null) => void;
}

export const BoardGrid: React.FC<BoardGridProps> = ({
  cellSize,
  focusedIndex,
  onChangeFocusedIndex,
}) => {
  const board = useGameStore((s) => s.board);
  const settings = useGameStore((s) => s.settings);
  const touchMode = useGameStore((s) => s.touchMode);
  const activeHint = useGameStore((s) => s.activeHint);
  const mineFullRevealed = useGameStore((s) => s.mineFullRevealed);
  const handleReveal = useGameStore((s) => s.handleReveal);
  const handleToggleMark = useGameStore((s) => s.handleToggleMark);
  const handleChord = useGameStore((s) => s.handleChord);

  const [hoveredClueIndex, setHoveredClueIndex] = useState<number | null>(null);

  useEffect(() => {
    setHoveredClueIndex(null);
  }, [board.cols, board.rows, board.firstClickIndex, board.status]);

  // Highlight 3x3 neighborhood around hovered (or keyboard-focused) revealed number
  const neighborFocusSet = useMemo(() => {
    const activeClue =
      hoveredClueIndex !== null
        ? hoveredClueIndex
        : focusedIndex !== null &&
            board.cells[focusedIndex]?.revealed &&
            board.cells[focusedIndex]?.adjacentMines > 0
          ? focusedIndex
          : null;

    if (activeClue === null || activeHint !== null) return new Set<number>();
    const cell = board.cells[activeClue];
    if (!cell || !cell.revealed || cell.adjacentMines <= 0) return new Set<number>();

    const neighbors = getNeighbors(activeClue, board.cols, board.rows);
    return new Set(neighbors.filter((n) => !board.cells[n].revealed));
  }, [hoveredClueIndex, focusedIndex, board, activeHint]);

  // Precompute O(1) hint highlight roles
  const hintRoleMap = useMemo(() => {
    const map = new Map<number, CellHintRole>();
    if (!activeHint) return map;

    const { step, stage } = activeHint;
    for (const idx of step.focusCells) {
      map.set(idx, 'focus');
    }
    for (const idx of step.sharedCells) {
      map.set(idx, 'shared');
    }
    for (const idx of step.secondaryClueCells) {
      map.set(idx, 'secondary-clue');
    }
    for (const idx of step.primaryClueCells) {
      map.set(idx, 'primary-clue');
    }

    if (stage === 'reveal') {
      const targetRole: CellHintRole =
        step.action === 'reveal'
          ? 'target-safe'
          : step.action === 'flag'
            ? 'target-mine'
            : 'target-unflag';
      for (const idx of step.targetCells) {
        map.set(idx, targetRole);
      }
    }

    return map;
  }, [activeHint]);

  const onRevealCb = useCallback(
    (idx: number) => {
      void handleReveal(idx);
    },
    [handleReveal],
  );

  const onToggleMarkCb = useCallback(
    (idx: number) => {
      handleToggleMark(idx);
    },
    [handleToggleMark],
  );

  const onChordCb = useCallback(
    (idx: number) => {
      handleChord(idx);
    },
    [handleChord],
  );

  const gapPx = cellSize >= 42 ? 6 : cellSize >= 32 ? 4 : 3;
  const padPx = cellSize >= 42 ? 12 : 8;

  return (
    <div
      role="grid"
      aria-label={`${board.cols} 列 ${board.rows} 行扫雷棋盘`}
      className={`ceramic-tray rounded-2xl inline-grid select-none ${
        activeHint ? 'board-hint-active' : ''
      }`}
      style={{
        gridTemplateColumns: `repeat(${board.cols}, ${cellSize}px)`,
        gap: `${gapPx}px`,
        padding: `${padPx}px`,
      }}
      onMouseLeave={() => setHoveredClueIndex(null)}
    >
      {board.cells.map((cell) => {
        const hintRole = hintRoleMap.get(cell.index) ?? 'none';
        const isWrongFlagOnLoss =
          mineFullRevealed && board.status === 'lost' && cell.mark === 'flag' && !cell.isMine;

        return (
          <CellTile
            key={cell.index}
            cell={cell}
            cellSize={cellSize}
            boardStatus={board.status}
            touchMode={touchMode}
            longPressMs={settings.longPressMs}
            isNeighborFocused={neighborFocusSet.has(cell.index)}
            isKeyboardFocused={focusedIndex === cell.index}
            hintActive={activeHint !== null}
            hintRole={hintRole}
            isWrongFlagOnLoss={isWrongFlagOnLoss}
            onReveal={onRevealCb}
            onToggleMark={onToggleMarkCb}
            onChord={onChordCb}
            onFocusClue={setHoveredClueIndex}
            onKeyboardFocus={onChangeFocusedIndex}
          />
        );
      })}
    </div>
  );
};
