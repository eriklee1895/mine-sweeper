import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { CeramicFlagIcon, CeramicMineIcon, CoachOwlAvatar } from './Icons';

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
}

interface MiniCellSpec {
  state: 'hidden' | 'revealed' | 'flag' | 'mine';
  num?: number;
  ring?: 'amber' | 'teal' | 'safe' | 'mine' | 'shared';
}

const MiniTile: React.FC<{ spec: MiniCellSpec }> = ({ spec }) => {
  const ringStyle: React.CSSProperties =
    spec.ring === 'amber'
      ? { boxShadow: '0 0 0 2.5px var(--accent-amber)' }
      : spec.ring === 'teal'
        ? { boxShadow: '0 0 0 2.5px var(--accent-teal)' }
        : spec.ring === 'safe'
          ? {
              backgroundColor: 'var(--accent-safe-soft)',
              boxShadow: '0 0 0 2.5px var(--accent-safe)',
            }
          : spec.ring === 'mine'
            ? {
                backgroundColor: 'var(--accent-mine-soft)',
                boxShadow: '0 0 0 2.5px var(--accent-mine)',
              }
            : spec.ring === 'shared'
              ? { outline: '2px dashed var(--accent-amber)', outlineOffset: '-3px' }
              : {};

  return (
    <div
      className={`w-10 h-10 rounded-lg flex items-center justify-center font-extrabold text-base tabular-nums ${
        spec.state === 'revealed' ? 'tile-revealed' : 'tile-unrevealed'
      }`}
      style={ringStyle}
    >
      {spec.state === 'revealed' && spec.num ? (
        <span className={`num-${spec.num}`}>{spec.num}</span>
      ) : spec.state === 'flag' ? (
        <CeramicFlagIcon className="w-7 h-7" />
      ) : spec.state === 'mine' ? (
        <CeramicMineIcon className="w-7 h-7" />
      ) : spec.ring === 'safe' ? (
        <span
          className="w-2.5 h-2.5 rounded-full"
          style={{ backgroundColor: 'var(--accent-safe)' }}
        />
      ) : null}
    </div>
  );
};

const LESSONS = [
  {
    badge: '第 1 课 · 认识数字',
    title: '每个数字都在告诉你：周围一圈藏着几颗雷',
    summary:
      '把一个数字放中间，它上、下、左、右加上四个斜角一共有 8 个邻居格子（九宫格）。数字是几，这 8 格里就恰好藏着几颗雷。',
    tip: '小窍门：玩的时候把鼠标停在数字上，它周围的未知格会微微亮起，数起来超级方便！',
    renderVisual: () => {
      const grid: MiniCellSpec[] = [
        { state: 'mine', ring: 'mine' },
        { state: 'hidden', ring: 'shared' },
        { state: 'hidden', ring: 'shared' },
        { state: 'hidden', ring: 'shared' },
        { state: 'revealed', num: 2, ring: 'amber' },
        { state: 'hidden', ring: 'shared' },
        { state: 'hidden', ring: 'shared' },
        { state: 'hidden', ring: 'shared' },
        { state: 'mine', ring: 'mine' },
      ];
      return (
        <div className="flex flex-col items-center gap-2">
          <div className="ceramic-tray p-2.5 rounded-xl grid grid-cols-3 gap-1.5">
            {grid.map((g, i) => (
              <MiniTile key={i} spec={g} />
            ))}
          </div>
          <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            中间是 <strong className="num-2">2</strong> → 周围 8 格里正好藏着 2 颗雷
          </span>
        </div>
      );
    },
  },
  {
    badge: '第 2 课 · 基础双招',
    title: '数满必雷 & 标满安全（80% 的局面靠这两招！）',
    summary:
      '先找“剩下的未知格数刚好等于缺雷数”的数字，把它们插满红旗；插完红旗后，如果旁边数字的雷已经凑齐，剩下的未知格就 100% 安全！',
    tip: '高手顺手技巧：当数字周围的红旗插满后，直接点一下这个数字，就能一键把剩下的安全格全部翻开！',
    renderVisual: () => {
      const leftGrid: MiniCellSpec[] = [
        { state: 'hidden', ring: 'mine' },
        { state: 'revealed', num: 1 },
        { state: 'revealed' },
        { state: 'revealed', num: 1 },
        { state: 'revealed', num: 1, ring: 'amber' },
        { state: 'revealed' },
        { state: 'revealed' },
        { state: 'revealed' },
        { state: 'revealed' },
      ];
      const rightGrid: MiniCellSpec[] = [
        { state: 'flag' },
        { state: 'hidden', ring: 'safe' },
        { state: 'revealed' },
        { state: 'hidden', ring: 'safe' },
        { state: 'revealed', num: 1, ring: 'amber' },
        { state: 'revealed' },
        { state: 'revealed' },
        { state: 'revealed' },
        { state: 'revealed' },
      ];
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col items-center gap-1.5">
            <div className="ceramic-tray p-2 rounded-xl grid grid-cols-3 gap-1.5">
              {leftGrid.map((g, i) => (
                <MiniTile key={i} spec={g} />
              ))}
            </div>
            <span className="text-xs font-bold" style={{ color: 'var(--accent-mine)' }}>
              数满必雷
            </span>
            <span className="text-[11px] text-center" style={{ color: 'var(--text-muted)' }}>
              琥珀圈的 1 周围只剩 1 格 → 必是雷
            </span>
          </div>

          <div className="flex flex-col items-center gap-1.5">
            <div className="ceramic-tray p-2 rounded-xl grid grid-cols-3 gap-1.5">
              {rightGrid.map((g, i) => (
                <MiniTile key={i} spec={g} />
              ))}
            </div>
            <span className="text-xs font-bold" style={{ color: 'var(--accent-safe)' }}>
              标满安全
            </span>
            <span className="text-[11px] text-center" style={{ color: 'var(--text-muted)' }}>
              琥珀圈的 1 已有 1 面旗 → 绿圈全安全
            </span>
          </div>
        </div>
      );
    },
  },
  {
    badge: '第 3 课 · 进阶妙招',
    title: '1-2 对比减法：把两个相邻数字放在一起相减',
    summary:
      '单看一个数字推不出来时，试着对比相邻的两个数字：琥珀圈的 1 告诉我们“虚线公共区里有 1 颗雷”；青蓝圈的 2 减掉公共区的 1 颗雷，多出来的那一格就必须是雷！',
    tip: '卡壳时随时点「推理提示」，教练会先亮出琥珀圈和青蓝圈，一步步陪你练熟这招！',
    renderVisual: () => {
      const grid: MiniCellSpec[] = [
        { state: 'hidden', ring: 'shared' },
        { state: 'hidden', ring: 'shared' },
        { state: 'hidden', ring: 'mine' },
        { state: 'hidden' },
        { state: 'revealed', num: 1, ring: 'amber' },
        { state: 'revealed', num: 2, ring: 'teal' },
        { state: 'revealed', num: 2 },
        { state: 'revealed', num: 1 },
      ];
      return (
        <div className="flex flex-col items-center gap-2">
          <div className="ceramic-tray p-2.5 rounded-xl grid grid-cols-4 gap-1.5">
            {grid.map((g, i) => (
              <MiniTile key={i} spec={g} />
            ))}
          </div>
          <span className="text-xs text-center leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            虚线 2 格里恰有 <strong>1</strong> 颗雷（由琥珀 <strong className="num-1">1</strong> 决定）→ 青蓝{' '}
            <strong className="num-2">2</strong> 右上独有格必是第 2 颗雷！
          </span>
        </div>
      );
    },
  },
];

export const GuideModal: React.FC<GuideModalProps> = ({ open, onClose }) => {
  const [stepIndex, setStepIndex] = useState(0);

  if (!open) return null;

  const lesson = LESSONS[stepIndex];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="推理小课堂"
        className="ceramic-card w-full max-w-lg rounded-3xl p-5 sm:p-6 flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <CoachOwlAvatar
              mood={stepIndex === LESSONS.length - 1 ? 'win' : 'think'}
              className="w-11 h-11"
            />
            <div>
              <h2 className="text-base sm:text-lg font-bold leading-tight">1 分钟推理小课堂</h2>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                小猫头鹰陪你 3 招看懂扫雷逻辑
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

        {/* Lesson step indicator */}
        <div className="flex items-center gap-1.5">
          {LESSONS.map((item, idx) => (
            <button
              key={item.badge}
              type="button"
              onClick={() => setStepIndex(idx)}
              className="flex-1 h-1.5 rounded-full cursor-pointer transition-all"
              style={{
                backgroundColor:
                  idx === stepIndex ? 'var(--accent-amber)' : 'var(--border-subtle)',
              }}
              aria-label={item.badge}
            />
          ))}
        </div>

        <div className="flex flex-col gap-3">
          <span
            className="self-start px-2.5 py-0.5 rounded-full text-xs font-bold"
            style={{
              backgroundColor: 'var(--accent-amber-soft)',
              color: 'var(--accent-amber)',
            }}
          >
            {lesson.badge}
          </span>
          <h3 className="text-sm sm:text-base font-bold leading-snug">{lesson.title}</h3>
          <p className="text-xs sm:text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {lesson.summary}
          </p>

          <div
            className="rounded-2xl p-4 flex items-center justify-center"
            style={{ backgroundColor: 'var(--bg-canvas)' }}
          >
            {lesson.renderVisual()}
          </div>

          <p
            className="text-xs rounded-xl px-3.5 py-2.5 leading-relaxed"
            style={{
              backgroundColor: 'var(--accent-amber-soft)',
              color: 'var(--text-primary)',
            }}
          >
            {lesson.tip}
          </p>
        </div>

        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            className="ceramic-btn px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
            上一课
          </button>

          {stepIndex < LESSONS.length - 1 ? (
            <button
              type="button"
              onClick={() => setStepIndex((i) => i + 1)}
              className="px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer text-white"
              style={{ backgroundColor: 'var(--accent-amber)' }}
            >
              下一课
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer text-white"
              style={{ backgroundColor: 'var(--accent-safe)' }}
            >
              我学会啦，去推理！
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
