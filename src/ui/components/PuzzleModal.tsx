import { CheckCircle2, Dices, Play, Sparkles, X } from 'lucide-react';
import type React from 'react';
import { REASONING_PUZZLES } from '../../engine/puzzles';
import type { PuzzleBelt } from '../../engine/types';
import { useGameStore } from '../../state/useGameStore';
import { CoachOwlAvatar } from './Icons';

interface PuzzleModalProps {
  open: boolean;
  onClose: () => void;
}

const BELT_SECTIONS: Array<{
  belt: PuzzleBelt;
  title: string;
  subtitle: string;
  color: string;
  bg: string;
}> = [
  {
    belt: 'starter',
    title: '入门段 · 基础直觉',
    subtitle: '掌握「数满必雷」与「标满安全」，几秒就能看透基础局面',
    color: 'var(--accent-safe)',
    bg: 'var(--accent-safe-soft)',
  },
  {
    belt: 'intermediate',
    title: '进阶段 · 减法定律',
    subtitle: '把两个数字放在一起做减法，攻克 1-2、1-1、1-2-1 经典阵型',
    color: 'var(--accent-teal)',
    bg: 'var(--accent-teal-soft)',
  },
  {
    belt: 'master',
    title: '高手段 · 全局与综合',
    subtitle: '结合顶部剩余雷数算总账，串联多招一口气破阵',
    color: 'var(--accent-amber)',
    bg: 'var(--accent-amber-soft)',
  },
];

export const PuzzleModal: React.FC<PuzzleModalProps> = ({ open, onClose }) => {
  const completedPuzzles = useGameStore((s) => s.completedPuzzles);
  const activePuzzleId = useGameStore((s) => s.activePuzzleId);
  const startPuzzle = useGameStore((s) => s.startPuzzle);
  const startRandomEndgame = useGameStore((s) => s.startRandomEndgame);

  if (!open) return null;

  const doneCount = REASONING_PUZZLES.filter((p) => completedPuzzles.includes(p.id)).length;
  const pct = Math.round((doneCount / REASONING_PUZZLES.length) * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="关闭推理道馆"
        tabIndex={-1}
        onClick={onClose}
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px] cursor-default"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="推理道馆"
        className="relative z-10 ceramic-card w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl p-5 sm:p-6 flex flex-col gap-4"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <CoachOwlAvatar
              mood={doneCount === REASONING_PUZZLES.length ? 'win' : 'think'}
              className="w-12 h-12"
            />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold leading-tight">
                  推理道馆 · 残局训练营
                </h2>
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
                  已通关 {doneCount} / {REASONING_PUZZLES.length}
                </span>
              </div>
              <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                跳过枯燥开荒，用 30 秒精巧小残局专练每一种逻辑思维！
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

        {/* Overall Dojo Progress Bar */}
        <div className="flex items-center gap-3">
          <div
            className="flex-1 h-2 rounded-full overflow-hidden"
            style={{ backgroundColor: 'var(--bg-tray)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${pct}%`,
                backgroundColor:
                  doneCount === REASONING_PUZZLES.length
                    ? 'var(--accent-safe)'
                    : 'var(--accent-amber)',
              }}
            />
          </div>
          <span
            className="text-xs font-bold tabular-nums shrink-0"
            style={{ color: 'var(--text-secondary)' }}
          >
            {pct}%
          </span>
        </div>

        {/* Instant Random 30s Endgame Card */}
        <button
          type="button"
          onClick={() => {
            startRandomEndgame();
            onClose();
          }}
          className="w-full text-left rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3 cursor-pointer transition-all hover:-translate-y-0.5"
          style={{
            backgroundColor: 'var(--accent-amber-soft)',
            border: '1.5px solid var(--accent-amber)',
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white shadow-sm"
              style={{ backgroundColor: 'var(--accent-amber)' }}
            >
              <Dices className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold flex items-center gap-1.5">
                <span>随机抽一道 30 秒残局</span>
                <span
                  className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                  style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--accent-amber)' }}
                >
                  无限题库 · 100% 无猜
                </span>
              </div>
              <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                实时从无猜棋盘截取最后 4–8 步关键收官局面，每次都是全新的推理题！
              </p>
            </div>
          </div>
          <Play className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-amber)' }} />
        </button>

        {/* 3-Belt Curated Curriculum */}
        <div className="flex flex-col gap-4">
          {BELT_SECTIONS.map((section) => {
            const items = REASONING_PUZZLES.filter((p) => p.belt === section.belt);
            const sectionDone = items.filter((p) => completedPuzzles.includes(p.id)).length;

            return (
              <div key={section.belt} className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <span
                      className="text-xs font-extrabold px-2 py-0.5 rounded-md mr-2"
                      style={{ backgroundColor: section.bg, color: section.color }}
                    >
                      {section.title}
                    </span>
                    <span
                      className="text-[11px] hidden sm:inline"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {section.subtitle}
                    </span>
                  </div>
                  <span
                    className="text-[11px] font-bold tabular-nums shrink-0"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {sectionDone}/{items.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {items.map((puzzle) => {
                    const done = completedPuzzles.includes(puzzle.id);
                    const current = activePuzzleId === puzzle.id;

                    return (
                      <button
                        key={puzzle.id}
                        type="button"
                        onClick={() => {
                          startPuzzle(puzzle.id);
                          onClose();
                        }}
                        className="text-left rounded-2xl p-3 flex flex-col gap-1.5 cursor-pointer transition-all hover:-translate-y-0.5"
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
                              className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                              style={{ backgroundColor: section.bg, color: section.color }}
                            >
                              {puzzle.skillBadge}
                            </span>
                            <span
                              className="text-[11px] font-semibold"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              第 {puzzle.order} 关
                            </span>
                          </div>
                          {done ? (
                            <CheckCircle2
                              className="w-4 h-4 shrink-0"
                              style={{ color: 'var(--accent-safe)' }}
                            />
                          ) : (
                            <Play
                              className="w-3.5 h-3.5 shrink-0"
                              style={{ color: section.color }}
                            />
                          )}
                        </div>

                        <div className="text-sm font-bold leading-snug">{puzzle.title}</div>
                        <p
                          className="text-[11px] leading-relaxed line-clamp-2"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {puzzle.goalSummary}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div
          className="rounded-xl px-3.5 py-2.5 flex items-center gap-2 text-xs"
          style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-secondary)' }}
        >
          <Sparkles className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-amber)' }} />
          <span>卡壳时点「推理提示」，小猫头鹰会先用 2 选 1 互动小问答陪孩子自己推出来！</span>
        </div>
      </div>
    </div>
  );
};
