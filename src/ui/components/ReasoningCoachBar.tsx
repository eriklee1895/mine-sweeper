import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react';
import { DIFFICULTY_PRESETS } from '../../engine/presets';
import type { DifficultyId } from '../../engine/types';
import { useGameStore } from '../../state/useGameStore';
import { CoachOwlAvatar } from './Icons';

function formatElapsedReadable(ms: number): string {
  const sec = ms / 1000;
  if (sec < 60) return `${sec.toFixed(1)} 秒`;
  const m = Math.floor(sec / 60);
  const rem = (sec % 60).toFixed(1);
  return `${m} 分 ${rem} 秒`;
}

const NEXT_DIFFICULTY: Partial<Record<DifficultyId, DifficultyId>> = {
  starter: 'beginner',
  beginner: 'intermediate',
  intermediate: 'expert',
};

export const ReasoningCoachBar: React.FC = () => {
  const board = useGameStore((s) => s.board);
  const settings = useGameStore((s) => s.settings);
  const activeHint = useGameStore((s) => s.activeHint);
  const hintFeedbackMessage = useGameStore((s) => s.hintFeedbackMessage);
  const mineFullRevealed = useGameStore((s) => s.mineFullRevealed);
  const lastGameSummary = useGameStore((s) => s.lastGameSummary);
  const requestHint = useGameStore((s) => s.requestHint);
  const clearHint = useGameStore((s) => s.clearHint);
  const undoMineHit = useGameStore((s) => s.undoMineHit);
  const revealAllOnLoss = useGameStore((s) => s.revealAllOnLoss);
  const newGame = useGameStore((s) => s.newGame);
  const setDifficulty = useGameStore((s) => s.setDifficulty);
  const updateSettings = useGameStore((s) => s.updateSettings);

  // 1. Victory Card
  if (board.status === 'won' && lastGameSummary) {
    const nextDiff = NEXT_DIFFICULTY[settings.difficultyId];
    return (
      <section
        aria-live="polite"
        className="w-full max-w-2xl mx-auto px-3 sm:px-6"
      >
        <div
          className="ceramic-card rounded-2xl p-4 sm:p-5 flex flex-col gap-3"
          style={{ borderColor: 'var(--accent-safe)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <CoachOwlAvatar
                mood="win"
                alt="欢呼庆祝的陶瓷小猫头鹰"
                className="w-16 h-16 sm:w-[72px] sm:h-[72px]"
              />
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-sm sm:text-base font-bold">太棒了！全盘推理通关</h2>
                  {lastGameSummary.independent ? (
                    <span
                      className="px-2 py-0.5 rounded-full text-[11px] font-semibold"
                      style={{
                        backgroundColor: 'var(--accent-safe-soft)',
                        color: 'var(--accent-safe)',
                      }}
                    >
                      独立推理通关
                    </span>
                  ) : (
                    <span
                      className="px-2 py-0.5 rounded-full text-[11px] font-semibold"
                      style={{
                        backgroundColor: 'var(--accent-amber-soft)',
                        color: 'var(--accent-amber)',
                      }}
                    >
                      教练辅助通关
                    </span>
                  )}
                  {lastGameSummary.isNewPB && (
                    <span
                      className="px-2 py-0.5 rounded-full text-[11px] font-semibold"
                      style={{
                        backgroundColor: 'var(--accent-amber-soft)',
                        color: 'var(--accent-amber)',
                      }}
                    >
                      新纪录 PB!
                    </span>
                  )}
                </div>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  用时 {formatElapsedReadable(lastGameSummary.elapsedMs)} · 3BV{' '}
                  <strong className="tabular-nums">{lastGameSummary.threeBV}</strong> · 速度{' '}
                  <strong className="tabular-nums">{lastGameSummary.threeBVs}</strong> 3BV/s
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => newGame()}
                className="ceramic-btn px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                再来一局
              </button>
              {nextDiff && (
                <button
                  type="button"
                  onClick={() => setDifficulty(nextDiff)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer text-white shadow-sm"
                  style={{ backgroundColor: 'var(--accent-safe)' }}
                >
                  挑战{DIFFICULTY_PRESETS[nextDiff as Exclude<DifficultyId, 'custom'>].label}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // 2. Gentle Mine-Undo Learning Banner
  if (board.status === 'lost') {
    return (
      <section
        aria-live="polite"
        className="w-full max-w-2xl mx-auto px-3 sm:px-6"
      >
        <div
          className="ceramic-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{ borderColor: 'var(--accent-mine)' }}
        >
          <div className="flex items-center gap-3">
            <CoachOwlAvatar
              mood="comfort"
              alt="捧着暖光小灯泡鼓励你的小猫头鹰"
              className="w-14 h-14 sm:w-16 sm:h-16"
            />
            <div>
              <h2 className="text-sm font-bold flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full inline-block"
                  style={{ backgroundColor: 'var(--accent-mine)' }}
                />
                {mineFullRevealed ? '这一局踩到雷啦' : '哎呀，踩到一颗小地雷啦～'}
              </h2>
              <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                {mineFullRevealed
                  ? '没关系，看看雷的分布，下一局用推理一步步找出来！'
                  : '没关系，逻辑就是从试错里练出来的。你可以撤回这一步，再仔细推一推！'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!mineFullRevealed && settings.allowUndoOnMine && (
              <>
                <button
                  type="button"
                  onClick={() => undoMineHit(false)}
                  className="ceramic-btn px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  撤回一步
                </button>
                <button
                  type="button"
                  onClick={() => undoMineHit(true)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer text-white shadow-sm"
                  style={{ backgroundColor: 'var(--accent-amber)' }}
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  撤回并看怎么推
                </button>
                <button
                  type="button"
                  onClick={revealAllOnLoss}
                  className="px-2.5 py-2 rounded-xl text-xs font-medium cursor-pointer hover:underline"
                  style={{ color: 'var(--text-muted)' }}
                >
                  查看全盘
                </button>
              </>
            )}

            {(mineFullRevealed || !settings.allowUndoOnMine) && (
              <button
                type="button"
                onClick={() => newGame()}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer text-white shadow-sm"
                style={{ backgroundColor: 'var(--accent-amber)' }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                重新开始
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  // 3. Active Two-Step Reasoning Coach Card
  if (activeHint) {
    const { stage, step } = activeHint;
    const isReveal = stage === 'reveal';
    const hasSecondary = step.secondaryClueCells.length > 0;

    return (
      <section
        aria-live="polite"
        className="w-full max-w-2xl mx-auto px-3 sm:px-6"
      >
        <div
          className="ceramic-card rounded-2xl p-4 flex flex-col gap-3"
          style={{
            borderColor: isReveal
              ? step.action === 'reveal'
                ? 'var(--accent-safe)'
                : 'var(--accent-mine)'
              : 'var(--accent-amber)',
          }}
        >
          {/* Header badges */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold"
                style={{
                  backgroundColor: 'var(--accent-amber-soft)',
                  color: 'var(--accent-amber)',
                }}
              >
                <Lightbulb className="w-3.5 h-3.5" />
                {step.techniqueLabel}
              </span>
              <span
                className="text-xs font-semibold px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor: isReveal ? 'var(--accent-safe-soft)' : 'var(--bg-tray)',
                  color: isReveal ? 'var(--accent-safe)' : 'var(--text-secondary)',
                }}
              >
                {isReveal ? '第 2 步 · 推理结论' : '第 1 步 · 先自己想想'}
              </span>

              {/* Visual ring legend */}
              <div className="hidden sm:flex items-center gap-2.5 text-[11px] ml-1" style={{ color: 'var(--text-muted)' }}>
                {step.primaryClueCells.length > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full border-2" style={{ borderColor: 'var(--accent-amber)' }} />
                    主依据
                  </span>
                )}
                {hasSecondary && (
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full border-2" style={{ borderColor: 'var(--accent-teal)' }} />
                    对比依据
                  </span>
                )}
                {step.sharedCells.length > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded border border-dashed" style={{ borderColor: 'var(--accent-amber)' }} />
                    公共区
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={clearHint}
              className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--bg-surface-hover)] cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
              aria-label="关闭推理提示"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body: Step-by-step guided thinking OR Conclusion */}
          <div className="flex items-start gap-3">
            <CoachOwlAvatar
              mood="think"
              alt="举着放大镜思考的小猫头鹰教练"
              className="w-12 h-12 sm:w-16 sm:h-16 mt-0.5"
            />
            <div className="flex-1 min-w-0">
              {!isReveal ? (
                <div className="flex flex-col gap-2">
                  <ol className="flex flex-col gap-1.5 text-xs sm:text-[13px] leading-relaxed">
                    {step.guideSteps.map((line, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span
                          className="w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5"
                          style={{
                            backgroundColor: 'var(--bg-tray)',
                            color: 'var(--accent-amber)',
                          }}
                        >
                          {idx + 1}
                        </span>
                        <span style={{ color: 'var(--text-primary)' }}>{line}</span>
                      </li>
                    ))}
                  </ol>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      想出答案就可以直接动手点击棋盘，或者再看结论：
                    </span>
                    <button
                      type="button"
                      onClick={requestHint}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer text-white shrink-0 shadow-sm"
                      style={{ backgroundColor: 'var(--accent-amber)' }}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      看推导结论
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <p className="text-xs sm:text-[13px] leading-relaxed font-medium">
                    {step.revealExplanation}
                  </p>
                  <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: step.action === 'reveal' ? 'var(--accent-safe)' : 'var(--accent-mine)' }}>
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      {step.action === 'reveal'
                        ? '现在轮到你亲手点开亮起绿圈的安全格啦！'
                        : step.action === 'flag'
                          ? '现在轮到你给亮起红标的格子插上小红旗啦！'
                          : '先取消红虚线格子上的小红旗，就可以继续推理啦！'}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // 4. Fallback message when classic mode hits a pure guess
  if (hintFeedbackMessage) {
    return (
      <section className="w-full max-w-2xl mx-auto px-3 sm:px-6">
        <div className="ceramic-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span style={{ color: 'var(--text-secondary)' }}>{hintFeedbackMessage}</span>
          <div className="flex items-center gap-2">
            {settings.boardMode === 'classic' && (
              <button
                type="button"
                onClick={() => updateSettings({ boardMode: 'no-guess' })}
                className="px-3 py-1.5 rounded-lg font-semibold cursor-pointer inline-flex items-center gap-1"
                style={{
                  backgroundColor: 'var(--accent-safe-soft)',
                  color: 'var(--accent-safe)',
                }}
              >
                <Sparkles className="w-3.5 h-3.5" />
                切到无猜模式
              </button>
            )}
            <button
              type="button"
              onClick={clearHint}
              className="p-1 rounded-lg cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
              aria-label="关闭提示"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    );
  }

  return null;
};
