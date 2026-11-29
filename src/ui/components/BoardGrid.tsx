import type React from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { analyzeDraftConflicts, getNeighbors } from '../../engine/board';
import { useGameStore } from '../../state/useGameStore';
import { type CellHintRole, CellTile } from './CellTile';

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
  const draftMarks = useGameStore((s) => s.draftMarks);
  const activeHint = useGameStore((s) => s.activeHint);
  const mineFullRevealed = useGameStore((s) => s.mineFullRevealed);
  const handleReveal = useGameStore((s) => s.handleReveal);
  const handleToggleMark = useGameStore((s) => s.handleToggleMark);
  const handleToggleDraft = useGameStore((s) => s.handleToggleDraft);
  const handleChord = useGameStore((s) => s.handleChord);

  const [hoveredClueIndex, setHoveredClueIndex] = useState<number | null>(null);
  const isKidsMode = settings.experienceMode === 'kids';

  const resetKey = `${board.cols}x${board.rows}:${board.firstClickIndex}:${board.status}:${isKidsMode}`;
  useEffect(() => {
    if (resetKey) {
      setHoveredClueIndex(null);
    }
  }, [resetKey]);

  // Kids Mode cognitive scaffolding:
  // - satisfied (all surrounding cells resolved cleanly -> gentle visual de-noising)
  // - overFlagged (flags > number -> instant contradiction alert for kids)
  // - draftConflicts (purely checks pencil-draft hypotheses against visible clues)
  // - hoveredSummary (mini mental-math readout above tray)
  const { satisfiedSet, overFlaggedSet, draftConflictSet, hoveredSummary } = useMemo(() => {
    const satisfied = new Set<number>();
    const overFlagged = new Set<number>();
    const draftConflictIndices = new Set<number>();
    if (!isKidsMode) {
      return {
        satisfiedSet: satisfied,
        overFlaggedSet: overFlagged,
        draftConflictSet: draftConflictIndices,
        hoveredSummary: null,
      };
    }

    const conflicts = analyzeDraftConflicts(board, draftMarks);
    for (const cf of conflicts) {
      draftConflictIndices.add(cf.clueIndex);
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
      clueNumber?: number;
      text: string;
    } | null = null;

    // Priority 1: Live draft hypothesis contradiction (instant Proof-by-Contradiction feedback!)
    if (conflicts.length > 0 && board.status === 'playing') {
      const first = conflicts[0];
      summary = {
        tone: 'overflagged',
        text:
          first.kind === 'too-many'
            ? `⚡ 假设撞车啦！数字 ${first.clueNumber} 周围（红旗+草稿雷）已有 ${first.assumedMines} 颗，超标啦——说明这个假设不成立！`
            : `⚡ 假设撞车啦！数字 ${first.clueNumber} 按现在的草稿最多只能放 ${first.maxPossibleMines} 颗雷，凑不够啦——说明这个假设不成立！`,
      };
    } else if (activeClue !== null && board.status === 'playing') {
      const c = board.cells[activeClue];
      if (c?.revealed && c.adjacentMines > 0) {
        const nbs = getNeighbors(activeClue, board.cols, board.rows);
        let flags = 0;
        let draftMines = 0;
        let draftSafes = 0;
        let unknowns = 0;
        for (const n of nbs) {
          const nb = board.cells[n];
          if (nb.mark === 'flag') flags++;
          else if (!nb.revealed) {
            unknowns++;
            if (draftMarks[n] === 'mine') draftMines++;
            else if (draftMarks[n] === 'safe') draftSafes++;
          }
        }
        const remaining = c.adjacentMines - flags;
        if (remaining < 0) {
          summary = {
            tone: 'overflagged',
            clueNumber: c.adjacentMines,
            text: `旁边插了 ${flags} 面旗（多插了 ${Math.abs(remaining)} 面旗，快检查一下！）`,
          };
        } else if (remaining === 0 && unknowns > 0) {
          summary = {
            tone: 'ready',
            clueNumber: c.adjacentMines,
            text: `雷已找齐！再点一下它就能一键翻开剩下的 ${unknowns} 格`,
          };
        } else if (unknowns > 0) {
          const draftNote =
            draftMines > 0 || draftSafes > 0
              ? `（草稿假设：${draftMines} 雷 / ${draftSafes} 安全）`
              : '';
          summary = {
            tone: 'normal',
            clueNumber: c.adjacentMines,
            text: `已插 ${flags} 旗 · 还差 ${remaining} 颗雷 · 亮起 ${unknowns} 个未知格${draftNote}`,
          };
        }
      }
    } else if (overFlagged.size > 0 && board.status === 'playing') {
      summary = {
        tone: 'overflagged',
        text: `有 ${overFlagged.size} 个数字周围的红旗插超标啦（红色虚线格），先检查一下小红旗哦！`,
      };
    } else if (touchMode === 'draft' && board.status === 'playing') {
      const count = Object.keys(draftMarks).length;
      summary = {
        tone: 'normal',
        text:
          count > 0
            ? `✏️ 草稿演练中（已画 ${count} 处假设，目前无矛盾）· 点未翻格切换 ✕假设雷 / ○假设安全 / 清除`
            : '✏️ 草稿模式绝不踩雷：点未翻格画 ✕ 假设是雷、再点画 ○ 假设安全，帮你试演反证！',
      };
    }

    return {
      satisfiedSet: satisfied,
      overFlaggedSet: overFlagged,
      draftConflictSet: draftConflictIndices,
      hoveredSummary: summary,
    };
  }, [board, hoveredClueIndex, focusedIndex, isKidsMode, draftMarks, touchMode]);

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

    if (activeClue === null || (activeHint !== null && activeHint.stage !== 'spotlight')) {
      return new Set<number>();
    }
    const cell = board.cells[activeClue];
    if (!cell?.revealed || cell.adjacentMines <= 0) return new Set<number>();

    const neighbors = getNeighbors(activeClue, board.cols, board.rows);
    return new Set(neighbors.filter((n) => !board.cells[n].revealed));
  }, [hoveredClueIndex, focusedIndex, board, activeHint, isKidsMode]);

  // Precompute O(1) hint highlight roles & detective corner labels (A / B / ★)
  const { hintRoleMap, spotlightLabelMap } = useMemo(() => {
    const roles = new Map<number, CellHintRole>();
    const labels = new Map<number, string>();
    if (!activeHint) return { hintRoleMap: roles, spotlightLabelMap: labels };

    const { step, stage } = activeHint;
    const isPaired = step.secondaryClueCells.length > 0;

    // Stage 1 (Detective Spotlight): ONLY highlight starting clue numbers without spoiling target/shared cells
    if (stage === 'spotlight') {
      const hasClueCells = step.primaryClueCells.length > 0 || step.secondaryClueCells.length > 0;

      if (hasClueCells) {
        for (const idx of step.secondaryClueCells) {
          roles.set(idx, 'spotlight-secondary');
          labels.set(idx, 'B');
        }
        for (const idx of step.primaryClueCells) {
          roles.set(idx, 'spotlight-primary');
          if (isPaired) {
            labels.set(idx, 'A');
          } else if (step.primaryClueCells.length <= 2) {
            labels.set(idx, '★');
          }
        }
      } else {
        // Pure global count / orphan wrong-flag without adjacent clue number
        for (const idx of step.focusCells) {
          roles.set(idx, 'focus');
        }
      }
      return { hintRoleMap: roles, spotlightLabelMap: labels };
    }

    // Stage 2 (Clue) & Stage 3 (Reveal)
    for (const idx of step.focusCells) {
      roles.set(idx, 'focus');
    }
    for (const idx of step.sharedCells) {
      roles.set(idx, 'shared');
    }
    for (const idx of step.secondaryClueCells) {
      roles.set(idx, 'secondary-clue');
      if (isPaired) labels.set(idx, 'B');
    }
    for (const idx of step.primaryClueCells) {
      roles.set(idx, 'primary-clue');
      if (isPaired) labels.set(idx, 'A');
    }

    if (stage === 'reveal') {
      const targetRole: CellHintRole =
        step.action === 'reveal'
          ? 'target-safe'
          : step.action === 'flag'
            ? 'target-mine'
            : 'target-unflag';
      for (const idx of step.targetCells) {
        roles.set(idx, targetRole);
      }
    }

    return { hintRoleMap: roles, spotlightLabelMap: labels };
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

  const onToggleDraftCb = useCallback(
    (idx: number) => {
      handleToggleDraft(idx);
    },
    [handleToggleDraft],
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
        <div className="min-h-[30px] flex items-center justify-center px-2">
          {hoveredSummary ? (
            <div
              className="inline-flex flex-wrap items-center justify-center gap-1 px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold transition-all"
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
                      : 'var(--text-primary)',
              }}
            >
              {hoveredSummary.clueNumber !== undefined && (
                <>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full font-extrabold tabular-nums num-${hoveredSummary.clueNumber}`}
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    数字 {hoveredSummary.clueNumber}
                  </span>
                  <span
                    className="font-bold -ml-0.5"
                    style={{
                      color:
                        hoveredSummary.tone === 'overflagged'
                          ? 'var(--accent-mine)'
                          : hoveredSummary.tone === 'ready'
                            ? 'var(--accent-safe)'
                            : 'var(--accent-amber)',
                    }}
                  >
                    ：
                  </span>
                </>
              )}
              <span>{hoveredSummary.text}</span>
            </div>
          ) : null}
        </div>
      )}

      <section
        aria-label={`${board.cols} 列 ${board.rows} 行扫雷棋盘`}
        className={`ceramic-tray rounded-2xl inline-grid select-none ${
          activeHint
            ? activeHint.stage === 'spotlight'
              ? 'board-hint-spotlight'
              : 'board-hint-active'
            : ''
        } ${board.status === 'lost' ? 'tray-mine-bump' : ''}`}
        style={{
          gridTemplateColumns: `repeat(${board.cols}, ${cellSize}px)`,
          gap: `${gapPx}px`,
          padding: `${padPx}px`,
        }}
        onMouseLeave={() => setHoveredClueIndex(null)}
      >
        {board.cells.map((cell) => {
          const hintRole = hintRoleMap.get(cell.index) ?? 'none';
          const spotlightLabel = spotlightLabelMap.get(cell.index) ?? '';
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
              draftMark={isKidsMode ? (draftMarks[cell.index] ?? 'none') : 'none'}
              isDraftConflict={draftConflictSet.has(cell.index)}
              hintActive={activeHint !== null}
              hintRole={hintRole}
              spotlightLabel={spotlightLabel}
              isWrongFlagOnLoss={isWrongFlagOnLoss}
              onReveal={onRevealCb}
              onToggleMark={onToggleMarkCb}
              onToggleDraft={onToggleDraftCb}
              onChord={onChordCb}
              onFocusClue={setHoveredClueIndex}
              onKeyboardFocus={onChangeFocusedIndex}
            />
          );
        })}
      </section>
    </div>
  );
};
