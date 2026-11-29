import { Award, Brain, Flame, Lock, Sparkles, Trash2, X } from 'lucide-react';
import type React from 'react';
import { useMemo, useState } from 'react';
import { evaluateBadges } from '../../engine/badges';
import { DIFFICULTY_ORDER, DIFFICULTY_PRESETS } from '../../engine/presets';
import type { LearnableTechnique } from '../../engine/types';
import { useGameStore } from '../../state/useGameStore';
import { CeramicBadgeImage, CoachOwlAvatar } from './Icons';

interface StatsModalProps {
  open: boolean;
  onClose: () => void;
}

const TECHNIQUE_NAMES: Record<LearnableTechnique, string> = {
  'all-safe': '标满安全',
  'all-mines': '数满必雷',
  'subset-diff': '对比减法',
  'coupled-constraints': '联合推理',
  'global-count': '全局数雷',
};

function formatTimeMs(ms: number | null): string {
  if (ms === null) return '—';
  const totalSec = ms / 1000;
  if (totalSec < 60) return `${totalSec.toFixed(1)}s`;
  const m = Math.floor(totalSec / 60);
  const s = Math.floor(totalSec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const StatsModal: React.FC<StatsModalProps> = ({ open, onClose }) => {
  const stats = useGameStore((s) => s.stats);
  const coachTechniques = useGameStore((s) => s.coachTechniques);
  const completedPuzzles = useGameStore((s) => s.completedPuzzles);
  const resetStats = useGameStore((s) => s.resetStats);
  const [confirmReset, setConfirmReset] = useState(false);

  const badges = useMemo(
    () => evaluateBadges({ stats, coachTechniques, completedPuzzles }),
    [stats, coachTechniques, completedPuzzles],
  );

  if (!open) return null;

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  let totalWins = 0;
  let totalIndependent = 0;
  let maxStreak = 0;
  for (const id of DIFFICULTY_ORDER) {
    totalWins += stats[id].totalWins;
    totalIndependent += stats[id].independentWins;
    if (stats[id].bestStreak > maxStreak) maxStreak = stats[id].bestStreak;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="关闭成长统计"
        tabIndex={-1}
        onClick={onClose}
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px] cursor-default"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="成长统计与战绩"
        className="relative z-10 ceramic-card w-full max-w-xl max-h-[86vh] overflow-y-auto rounded-3xl p-5 sm:p-6 flex flex-col gap-5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <CoachOwlAvatar mood={totalWins > 0 ? 'win' : 'think'} className="w-11 h-11" />
            <div>
              <h2 className="text-base sm:text-lg font-bold leading-tight">推理成长与战绩纪录</h2>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {totalIndependent > 0
                  ? `已经独立推通 ${totalIndependent} 局，越来越厉害啦！`
                  : '每一次独立推理通关都会在这里留下成长足迹'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
            aria-label="关闭"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Ceramic Detective Badge Wall */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <h3
              className="text-xs font-bold flex items-center gap-1.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent-amber)' }} />
              推理小侦探 · 陶瓷勋章墙
            </h3>
            <span
              className="text-[11px] font-bold tabular-nums px-2 py-0.5 rounded-full"
              style={{
                backgroundColor:
                  unlockedCount === badges.length
                    ? 'var(--accent-safe-soft)'
                    : 'var(--accent-amber-soft)',
                color:
                  unlockedCount === badges.length ? 'var(--accent-safe)' : 'var(--accent-amber)',
              }}
            >
              已点亮 {unlockedCount} / {badges.length}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {badges.map((badge) => (
              <div
                key={badge.id}
                title={badge.unlockRule}
                className="rounded-2xl p-3 flex flex-col items-center text-center gap-1.5 transition-all"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: `1.5px solid ${
                    badge.unlocked ? 'var(--accent-amber)' : 'var(--border-subtle)'
                  }`,
                }}
              >
                <div className="relative flex items-center justify-center">
                  <CeramicBadgeImage
                    imageFile={badge.imageFile}
                    alt={badge.title}
                    unlocked={badge.unlocked}
                    className="w-16 h-16"
                  />
                  {!badge.unlocked && (
                    <span
                      className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full flex items-center justify-center"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-subtle)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <Lock className="w-2.5 h-2.5" />
                    </span>
                  )}
                </div>

                <div className="text-xs font-extrabold leading-tight">{badge.title}</div>
                <div
                  className="text-[10px] leading-snug line-clamp-2"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {badge.unlocked ? badge.subtitle : badge.unlockRule}
                </div>

                <span
                  className="mt-auto text-[10px] font-bold tabular-nums px-2 py-0.5 rounded-full"
                  style={{
                    backgroundColor: badge.unlocked ? 'var(--accent-safe-soft)' : 'var(--bg-tray)',
                    color: badge.unlocked ? 'var(--accent-safe)' : 'var(--text-muted)',
                  }}
                >
                  {badge.progressText}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Summary hero tiles */}
        <div className="grid grid-cols-3 gap-2.5">
          <div
            className="rounded-2xl p-3 flex flex-col gap-1"
            style={{ backgroundColor: 'var(--bg-canvas)' }}
          >
            <span
              className="text-[11px] flex items-center gap-1"
              style={{ color: 'var(--text-muted)' }}
            >
              <Award className="w-3.5 h-3.5" style={{ color: 'var(--accent-safe)' }} />
              总通关
            </span>
            <span className="text-xl font-extrabold tabular-nums">{totalWins}</span>
          </div>

          <div
            className="rounded-2xl p-3 flex flex-col gap-1"
            style={{ backgroundColor: 'var(--bg-canvas)' }}
          >
            <span
              className="text-[11px] flex items-center gap-1"
              style={{ color: 'var(--text-muted)' }}
            >
              <Brain className="w-3.5 h-3.5" style={{ color: 'var(--accent-amber)' }} />
              独立推理通关
            </span>
            <span className="text-xl font-extrabold tabular-nums">{totalIndependent}</span>
          </div>

          <div
            className="rounded-2xl p-3 flex flex-col gap-1"
            style={{ backgroundColor: 'var(--bg-canvas)' }}
          >
            <span
              className="text-[11px] flex items-center gap-1"
              style={{ color: 'var(--text-muted)' }}
            >
              <Flame className="w-3.5 h-3.5" style={{ color: 'var(--accent-mine)' }} />
              最高独立连胜
            </span>
            <span className="text-xl font-extrabold tabular-nums">{maxStreak}</span>
          </div>
        </div>

        {/* Per-difficulty breakdown */}
        <div className="flex flex-col gap-2">
          <h3
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: 'var(--text-muted)' }}
          >
            各难度纪录（PB 与 3BV/s 仅计入零提示零撤回的独立通关）
          </h3>
          <div
            className="rounded-2xl overflow-hidden border"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <table className="w-full text-xs text-left">
              <thead>
                <tr style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-muted)' }}>
                  <th className="py-2.5 px-3 font-semibold">难度</th>
                  <th className="py-2.5 px-2 font-semibold text-right">通关 / 局数</th>
                  <th className="py-2.5 px-2 font-semibold text-right">独立通关</th>
                  <th className="py-2.5 px-2 font-semibold text-right">最佳 PB</th>
                  <th className="py-2.5 px-3 font-semibold text-right">最高 3BV/s</th>
                </tr>
              </thead>
              <tbody>
                {DIFFICULTY_ORDER.map((id) => {
                  const row = stats[id];
                  const label = id === 'custom' ? '自定义' : DIFFICULTY_PRESETS[id].label;
                  return (
                    <tr
                      key={id}
                      className="border-t"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <td className="py-2.5 px-3 font-semibold">{label}</td>
                      <td
                        className="py-2.5 px-2 text-right tabular-nums"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {row.totalWins} / {row.gamesPlayed}
                      </td>
                      <td
                        className="py-2.5 px-2 text-right tabular-nums font-semibold"
                        style={{ color: 'var(--accent-safe)' }}
                      >
                        {row.independentWins}
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums font-semibold">
                        {formatTimeMs(row.bestTimeMs)}
                      </td>
                      <td
                        className="py-2.5 px-3 text-right tabular-nums"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {row.best3BVs !== null ? row.best3BVs.toFixed(2) : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Learned Reasoning Techniques */}
        <div className="flex flex-col gap-2">
          <h3
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: 'var(--text-muted)' }}
          >
            推理教练练习过的招式
          </h3>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(TECHNIQUE_NAMES) as LearnableTechnique[]).map((tech) => (
              <div
                key={tech}
                className="px-3 py-1.5 rounded-xl text-xs flex items-center gap-2"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <span className="font-medium">{TECHNIQUE_NAMES[tech]}</span>
                <span
                  className="font-bold tabular-nums px-1.5 py-0.5 rounded-md text-[11px]"
                  style={{
                    backgroundColor: 'var(--accent-amber-soft)',
                    color: 'var(--accent-amber)',
                  }}
                >
                  {coachTechniques[tech]} 次
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Reset footer */}
        <div className="flex items-center justify-end pt-1">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="text-xs font-medium flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-[var(--bg-surface-hover)] cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              <Trash2 className="w-3.5 h-3.5" />
              清空本地统计
            </button>
          ) : (
            <div className="flex items-center gap-2 text-xs">
              <span style={{ color: 'var(--accent-mine)' }}>确认清空全部战绩纪录吗？</span>
              <button
                type="button"
                onClick={() => {
                  resetStats();
                  setConfirmReset(false);
                }}
                className="px-3 py-1.5 rounded-lg font-semibold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--accent-mine)' }}
              >
                确认清空
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="ceramic-btn px-3 py-1.5 rounded-lg font-semibold cursor-pointer"
              >
                取消
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
