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
  const isKidsMode = settings.experienceMode === 'kids';

  useEffect(() => {
    setHoveredClueIndex(null);
  }, [board.cols, board.rows, board.firstClickIndex, board.status, isKidsMode]);

  // Kids Mode cognitive scaffolding:
  // - satisfied (all surrounding cells resolved cleanly -> gentle visual de-noising)
  // - overFlagged (flags > number -> instant contradiction alert for kids)
  // - hoveredSummary (mini mental-math readout above tray)
  const { satisfiedSet, overFlaggedSet, hoveredSummary } = useMemo(() => {
    const satisfied = new Set<number>();
    const overFlagged = new Set<number>();
    if (!isKidsMode) {
      return { satisfiedSet: satisfied, overFlaggedSet: overFlagged, hoveredSummary: null };
    }

    for (let i = 0; i < board.cells.length; i++) {
      const cell = board.cells[i];
      if (!cell.revealed || cell.adjacentMines <= 0) continue;
      const nbs = getNeighbors(i, board.cols, board.rows);
      let flags = 0;
      let unknowns = 0;
      for (const n of nbs) {
        const nb = board.cells[n];
        if (nb.mark === 'flag') flags++;
        else if (!nb.revealed) unknowns++;
      }
      if (flags > cell.adjacentMines) {
        overFlagged.add(i);
      } else if (unknowns === 0 && flags === cell.adjacentMines) {
        satisfied.add(i);
      }
    }

    const activeClue =
      hoveredClueIndex !== null
        ? hoveredClueIndex
        : focusedIndex !== null &&
            board.cells[focusedIndex]?.revealed &&
            board.cells[focusedIndex]?.adjacentMines > 0
          ? focusedIndex
          : null;

    let summary: {
      tone: 'normal' | 'ready' | 'overflagged';
      text: string;
    } | null = null;

    if (activeClue !== null && board.status === 'playing') {
      const c = board.cells[activeClue];
      if (c && c.revealed && c.adjacentMines > 0) {
        const nbs = getNeighbors(activeClue, board.cols, board.rows);
        let flags = 0;
        let unknowns = 0;
        for (const n of nbs) {
          const nb = board.cells[n];
          if (nb.mark === 'flag') flags++;
          else if (!nb.revealed) unknowns++;
        }
        const remaining = c.adjacentMines - flags;
        if (remaining < 0) {
          summary = {
            tone: 'overflagged',
            text: `数字 ${c.adjacentMines} 旁边插了 ${flags} 面旗（多插了 ${Math.abs(remaining)} 面旗，快检查一下！）`,
          };
        } else if (remaining === 0 && unknowns > 0) {
          summary = {
            tone: 'ready',
            text: `数字 ${c.adjacentMines} 的雷已找齐！再点一下它就能一键翻开剩下的 ${unknowns} 格`,
          };
        } else if (unknowns > 0) {
          summary = {
            tone: 'normal',
            text: `数字 ${c.adjacentMines} · 已插 ${flags} 旗 · 还差 ${remaining} 颗雷 · 亮起 ${unknowns} 个未知格`,
          };
        }
      }
    } else if (overFlagged.size > 0 && board.status === 'playing') {
      summary = {
        tone: 'overflagged',
        text: `有 ${overFlagged.size} 个数字周围的红旗插超标啦（红色虚线格），先检查一下小红旗哦！`,
      };
    }

    return {
      satisfiedSet: satisfied,
      overFlaggedSet: overFlagged,
      hoveredSummary: summary,
    };
  }, [board, hoveredClueIndex, focusedIndex, isKidsMode]);

  // Highlight 3x3 neighborhood around hovered (or keyboard-focused) revealed number in Kids Mode
  const neighborFocusSet = useMemo(() => {
    if (!isKidsMode) return new Set<number>();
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
  }, [hoveredClueIndex, focusedIndex, board, activeHint, isKidsMode]);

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
    <div className="flex flex-col items-center gap-2">
      {/* Live mini mental-math spatial bar (Kids Mode only; fixed height so zero layout shift) */}
      {isKidsMode && (
        <div className="min-h-[26px] flex items-center justify-center px-2">
          {hoveredSummary ? (
            <div
              className="inline-flex items-center px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold transition-all"
              style={{
                backgroundColor:
                  hoveredSummary.tone === 'overflagged'
                    ? 'var(--accent-mine-soft)'
                    : hoveredSummary.tone === 'ready'
                      ? 'var(--accent-safe-soft)'
                      : 'var(--accent-amber-soft)',
                color:
                  hoveredSummary.tone === 'overflagged'
                    ? 'var(--accent-mine)'
                    : hoveredSummary.tone === 'ready'
                      ? 'var(--accent-safe)'
                      : 'var(--accent-amber)',
              }}
            >
              {hoveredSummary.text}
            </div>
          ) : null}
        </div>
      )}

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
              isSatisfied={satisfiedSet.has(cell.index)}
              isOverFlagged={overFlaggedSet.has(cell.index)}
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
    </div>
  );
};
