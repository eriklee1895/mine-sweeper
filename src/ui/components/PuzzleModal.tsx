import React from 'react';
import { CheckCircle2, Play, Sparkles, X } from 'lucide-react';
import { REASONING_PUZZLES } from '../../engine/puzzles';
import { useGameStore } from '../../state/useGameStore';
import { CoachOwlAvatar } from './Icons';

interface PuzzleModalProps {
  open: boolean;
  onClose: () => void;
}

export const PuzzleModal: React.FC<PuzzleModalProps> = ({ open, onClose }) => {
  const completedPuzzles = useGameStore((s) => s.completedPuzzles);
  const activePuzzleId = useGameStore((s) => s.activePuzzleId);
  const startPuzzle = useGameStore((s) => s.startPuzzle);

  if (!open) return null;

  const doneCount = REASONING_PUZZLES.filter((p) => completedPuzzles.includes(p.id)).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="推理道馆"
        className="ceramic-card w-full max-w-xl max-h-[86vh] overflow-y-auto rounded-3xl p-5 sm:p-6 flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <CoachOwlAvatar
              mood={doneCount === REASONING_PUZZLES.length ? 'win' : 'think'}
              className="w-11 h-11"
            />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold leading-tight">推理道馆</h2>
                <span
                  className="px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums"
                  style={{
                    backgroundColor:
                      doneCount === REASONING_PUZZLES.length
                        ? 'var(--accent-safe-soft)'
                        : 'var(--accent-amber-soft)',
                    color:
                      doneCount === REASONING_PUZZLES.length
                        ? 'var(--accent-safe)'
                        : 'var(--accent-amber)',
                  }}
                >
                  已闯过 {doneCount} / {REASONING_PUZZLES.length} 关
                </span>
              </div>
              <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                每关只需 30 秒，像围棋死活题一样专攻扫雷核心推理招式
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-[var(--bg-surface-hover)] cursor-pointer shrink-0"
            style={{ color: 'var(--text-muted)' }}
            aria-label="关闭"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {REASONING_PUZZLES.map((puzzle) => {
            const done = completedPuzzles.includes(puzzle.id);
            const current = activePuzzleId === puzzle.id;
            const levelTone =
              puzzle.level === 'L1'
                ? { bg: 'var(--accent-safe-soft)', color: 'var(--accent-safe)' }
                : puzzle.level === 'L2'
                  ? { bg: 'var(--accent-teal-soft)', color: 'var(--accent-teal)' }
                  : { bg: 'var(--accent-amber-soft)', color: 'var(--accent-amber)' };

            return (
              <button
                key={puzzle.id}
                type="button"
                onClick={() => {
                  startPuzzle(puzzle.id);
                  onClose();
                }}
                className="text-left rounded-2xl p-3.5 flex flex-col gap-2 cursor-pointer transition-all hover:-translate-y-0.5"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: `1.5px solid ${
                    current
                      ? 'var(--accent-amber)'
                      : done
                        ? 'var(--accent-safe)'
                        : 'var(--border-subtle)'
                  }`,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                      style={{ backgroundColor: levelTone.bg, color: levelTone.color }}
                    >
                      {puzzle.skillBadge}
                    </span>
                    <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                      第 {puzzle.order} 关
                    </span>
                  </div>
                  {done ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-safe)' }} />
                  ) : (
                    <Play className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-amber)' }} />
                  )}
                </div>

                <div>
                  <div className="text-sm font-bold leading-snug">{puzzle.title}</div>
                  <p
                    className="text-[11px] mt-1 leading-relaxed line-clamp-2"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {puzzle.goalSummary}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div
          className="rounded-xl px-3.5 py-2.5 flex items-center gap-2 text-xs"
          style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-secondary)' }}
        >
          <Sparkles className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-amber)' }} />
          <span>每道残局都可以随时点「推理提示」，用互动小问答跟着小猫头鹰一步步推出来！</span>
        </div>
      </div>
    </div>
  );
};
