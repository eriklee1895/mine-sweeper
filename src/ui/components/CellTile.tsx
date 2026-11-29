import React, { useRef, useState } from 'react';
import type { CellState, DraftMark, GameStatus, TouchActionMode } from '../../engine/types';
import { CeramicFlagIcon, CeramicMineIcon } from './Icons';

export type CellHintRole =
  | 'none'
  | 'spotlight-primary'
  | 'spotlight-secondary'
  | 'primary-clue'
  | 'secondary-clue'
  | 'shared'
  | 'focus'
  | 'target-safe'
  | 'target-mine'
  | 'target-unflag';

interface CellTileProps {
  cell: CellState;
  cellSize: number;
  boardStatus: GameStatus;
  touchMode: TouchActionMode;
  longPressMs: number;
  isNeighborFocused: boolean;
  isKeyboardFocused: boolean;
  isSatisfied: boolean;
  isOverFlagged: boolean;
  draftMark: DraftMark;
  isDraftConflict: boolean;
  hintActive: boolean;
  hintRole: CellHintRole;
  spotlightLabel: string;
  isWrongFlagOnLoss: boolean;
  onReveal: (index: number) => void;
  onToggleMark: (index: number) => void;
  onToggleDraft: (index: number) => void;
  onChord: (index: number) => void;
  onFocusClue: (index: number | null) => void;
  onKeyboardFocus: (index: number) => void;
}

export const CellTile: React.FC<CellTileProps> = React.memo(
  ({
    cell,
    cellSize,
    boardStatus,
    touchMode,
    longPressMs,
    isNeighborFocused,
    isKeyboardFocused,
    isSatisfied,
    isOverFlagged,
    draftMark,
    isDraftConflict,
    hintActive,
    hintRole,
    spotlightLabel,
    isWrongFlagOnLoss,
    onReveal,
    onToggleMark,
    onToggleDraft,
    onChord,
    onFocusClue,
    onKeyboardFocus,
  }) => {
    const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const longPressFiredRef = useRef(false);
    const isTouchActiveRef = useRef(false);
    const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
    const [pressingLong, setPressingLong] = useState(false);

    const clearLongPress = () => {
      if (longPressTimerRef.current !== null) {
        clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
      setPressingLong(false);
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.button === 2) return;
      longPressFiredRef.current = false;
      isTouchActiveRef.current = e.pointerType === 'touch';
      onKeyboardFocus(cell.index);

      if (cell.revealed && cell.adjacentMines > 0) {
        onFocusClue(cell.index);
        return;
      }

      // Never trigger touch long-press reveal in draft mode so scratchpad stays 100% mine-safe
      if (
        e.pointerType === 'touch' &&
        boardStatus === 'playing' &&
        !cell.revealed &&
        touchMode !== 'draft'
      ) {
        pointerStartRef.current = { x: e.clientX, y: e.clientY };
        setPressingLong(true);
        longPressTimerRef.current = setTimeout(() => {
          longPressFiredRef.current = true;
          setPressingLong(false);
          if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
            try {
              navigator.vibrate(14);
            } catch {
              // ignore
            }
          }
          if (touchMode === 'reveal') {
            onToggleMark(cell.index);
          } else {
            onReveal(cell.index);
          }
        }, longPressMs);
      }
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
      if (!pointerStartRef.current) return;
      const dx = Math.abs(e.clientX - pointerStartRef.current.x);
      const dy = Math.abs(e.clientY - pointerStartRef.current.y);
      if (dx > 8 || dy > 8) {
        clearLongPress();
        pointerStartRef.current = null;
      }
    };

    const handlePointerUp = () => {
      isTouchActiveRef.current = false;
      clearLongPress();
      pointerStartRef.current = null;
    };

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (longPressFiredRef.current) {
        longPressFiredRef.current = false;
        e.preventDefault();
        return;
      }

      if (cell.revealed) {
        if (cell.adjacentMines > 0) {
          onChord(cell.index);
        }
        return;
      }

      // First click always reveals so child isn't stuck if touchMode happened to be flag
      if (boardStatus === 'idle') {
        onReveal(cell.index);
        return;
      }

      if (touchMode === 'draft') {
        onToggleDraft(cell.index);
      } else if (touchMode === 'flag') {
        onToggleMark(cell.index);
      } else {
        onReveal(cell.index);
      }
    };

    const handleContextMenu = (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
      // Mobile browsers emit `contextmenu` (~400-500ms) during a touch long-press;
      // ignore it when a touch pointer is active or long-press already handled it.
      if (longPressFiredRef.current || isTouchActiveRef.current) {
        return;
      }
      if (!cell.revealed && boardStatus === 'playing') {
        if (touchMode === 'draft') {
          onToggleDraft(cell.index);
        } else {
          onToggleMark(cell.index);
        }
      }
    };

    const handleMouseEnter = () => {
      if (cell.revealed && cell.adjacentMines > 0) {
        onFocusClue(cell.index);
      }
    };

    const handleMouseLeave = () => {
      clearLongPress();
      if (cell.revealed && cell.adjacentMines > 0) {
        onFocusClue(null);
      }
    };

    const isInteractive = boardStatus === 'idle' || boardStatus === 'playing';
    const rippleDelay = `${Math.min(cell.wave * 18, 220)}ms`;
    const winDelay = `${Math.min((cell.row + cell.col) * 26, 620)}ms`;
    const radiusPx = Math.max(5, Math.round(cellSize * 0.2));
    const fontSizePx = Math.max(13, Math.round(cellSize * 0.52));
    const iconSizePx = Math.max(18, Math.round(cellSize * 0.74));

    const isDimmed = hintActive && hintRole === 'none' && !isNeighborFocused;

    const hintClass =
      hintRole === 'spotlight-primary'
        ? 'tile-hint-spotlight-primary'
        : hintRole === 'spotlight-secondary'
          ? 'tile-hint-spotlight-secondary'
          : hintRole === 'primary-clue'
            ? 'tile-hint-primary'
            : hintRole === 'secondary-clue'
              ? 'tile-hint-secondary'
              : hintRole === 'shared'
                ? 'tile-hint-shared'
                : hintRole === 'focus'
                  ? 'tile-hint-focus'
                  : hintRole === 'target-safe'
                    ? 'tile-hint-target-safe'
                    : hintRole === 'target-mine'
                      ? 'tile-hint-target-mine'
                      : hintRole === 'target-unflag'
                        ? 'tile-hint-target-unflag'
                        : '';

    const baseStateClass = cell.exploded
      ? 'tile-exploded'
      : cell.revealed
        ? 'tile-revealed'
        : 'tile-unrevealed';

    const ariaLabel = cell.revealed
      ? cell.isMine
        ? `第 ${cell.row + 1} 行第 ${cell.col + 1} 列，地雷`
        : cell.adjacentMines > 0
          ? `第 ${cell.row + 1} 行第 ${cell.col + 1} 列，数字 ${cell.adjacentMines}`
          : `第 ${cell.row + 1} 行第 ${cell.col + 1} 列，安全空地`
      : cell.mark === 'flag'
        ? `第 ${cell.row + 1} 行第 ${cell.col + 1} 列，已插小红旗`
        : cell.mark === 'question'
          ? `第 ${cell.row + 1} 行第 ${cell.col + 1} 列，疑问标记`
          : draftMark === 'mine'
            ? `第 ${cell.row + 1} 行第 ${cell.col + 1} 列，草稿假设是雷`
            : draftMark === 'safe'
              ? `第 ${cell.row + 1} 行第 ${cell.col + 1} 列，草稿假设安全`
              : `第 ${cell.row + 1} 行第 ${cell.col + 1} 列，未翻开`;

    return (
      <button
        type="button"
        data-cell-index={cell.index}
        aria-label={ariaLabel}
        disabled={!isInteractive && !cell.revealed}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClick={handleClick}
        onContextMenu={handleContextMenu}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        style={
          {
            width: `${cellSize}px`,
            height: `${cellSize}px`,
            borderRadius: `${radiusPx}px`,
            fontSize: `${fontSizePx}px`,
            '--ripple-delay': rippleDelay,
            '--win-delay': winDelay,
            '--lp-ms': `${longPressMs}ms`,
            WebkitTouchCallout: 'none',
          } as React.CSSProperties
        }
        className={`relative select-none flex items-center justify-center font-extrabold tabular-nums leading-none cursor-pointer focus:outline-none ${baseStateClass} ${
          isNeighborFocused ? 'tile-neighbor-focus' : ''
        } ${isDimmed ? 'tile-dimmed' : ''} ${
          !hintActive && isSatisfied ? 'tile-satisfied' : ''
        } ${isOverFlagged ? 'tile-overflagged' : ''} ${
          !cell.revealed && draftMark === 'mine' ? 'tile-draft-mine' : ''
        } ${!cell.revealed && draftMark === 'safe' ? 'tile-draft-safe' : ''} ${
          isDraftConflict ? 'tile-draft-conflict' : ''
        } ${hintClass} ${
          boardStatus === 'won' && cell.revealed ? 'tile-win-shimmer' : ''
        } ${isKeyboardFocused ? 'ring-2 ring-[var(--accent-amber)] ring-offset-1 ring-offset-[var(--bg-tray)]' : ''}`}
      >
        {/* Content inside tile */}
        {cell.revealed ? (
          cell.isMine ? (
            <>
              {cell.exploded && (
                <>
                  <span aria-hidden="true" className="mine-blast-ring" />
                  <span aria-hidden="true" className="mine-blast-ring mine-blast-ring-delay" />
                </>
              )}
              <span
                className="relative z-10 flex items-center justify-center"
                style={{
                  width: iconSizePx,
                  height: iconSizePx,
                  color: cell.exploded ? 'var(--accent-mine)' : 'var(--text-secondary)',
                }}
              >
                <CeramicMineIcon className="w-full h-full" />
              </span>
            </>
          ) : cell.adjacentMines > 0 ? (
            <span className={`num-${cell.adjacentMines}`}>{cell.adjacentMines}</span>
          ) : null
        ) : cell.mark === 'flag' ? (
          <span
            className="flag-pop flex items-center justify-center relative"
            style={{ width: iconSizePx, height: iconSizePx, color: 'var(--text-primary)' }}
          >
            <CeramicFlagIcon className="w-full h-full" />
            {isWrongFlagOnLoss && (
              <span
                className="absolute inset-0 flex items-center justify-center text-xs font-black"
                style={{ color: 'var(--accent-mine)' }}
              >
                ×
              </span>
            )}
          </span>
        ) : cell.mark === 'question' ? (
          <span style={{ color: 'var(--accent-amber)' }}>?</span>
        ) : draftMark === 'mine' ? (
          <span
            className="flex flex-col items-center justify-center leading-none"
            style={{ color: 'var(--accent-amber)' }}
            aria-hidden="true"
          >
            <span className="text-[0.82em] font-black">✕</span>
          </span>
        ) : draftMark === 'safe' ? (
          <span
            className="flex items-center justify-center leading-none"
            style={{ color: 'var(--accent-teal)' }}
            aria-hidden="true"
          >
            <span className="text-[0.84em] font-black">○</span>
          </span>
        ) : hintRole === 'target-safe' ? (
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: 'var(--accent-safe)' }}
            aria-hidden="true"
          />
        ) : hintRole === 'target-mine' ? (
          <span
            className="opacity-70 flex items-center justify-center"
            style={{
              width: iconSizePx * 0.85,
              height: iconSizePx * 0.85,
              color: 'var(--accent-mine)',
            }}
            aria-hidden="true"
          >
            <CeramicFlagIcon className="w-full h-full" />
          </span>
        ) : null}

        {/* Stage 1 Detective Spotlight Corner Badge (A / B / ★) */}
        {spotlightLabel && (
          <span
            aria-hidden="true"
            className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full flex items-center justify-center text-[9px] font-black text-white shadow-sm pointer-events-none"
            style={{
              backgroundColor:
                hintRole === 'spotlight-secondary' || hintRole === 'secondary-clue'
                  ? 'var(--accent-teal)'
                  : 'var(--accent-amber)',
            }}
          >
            {spotlightLabel}
          </span>
        )}

        {/* Touch Long-Press Circular Feedback */}
        {pressingLong && (
          <svg
            viewBox="0 0 36 36"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <circle
              cx="18"
              cy="18"
              r="14"
              fill="none"
              stroke="var(--accent-amber)"
              strokeWidth="2.5"
              strokeLinecap="round"
              transform="rotate(-90 18 18)"
              className="long-press-progress"
            />
          </svg>
        )}
      </button>
    );
  },
);

CellTile.displayName = 'CellTile';
