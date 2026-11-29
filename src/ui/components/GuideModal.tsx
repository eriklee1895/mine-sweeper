import {
  BookOpen,
  Brain,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
import { CeramicFlagIcon, CeramicMineIcon, CoachOwlAvatar } from './Icons';

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
  onOpenDojo?: () => void;
}

type GuideTrackId = 'basics' | 'reasoning';

interface MiniCellSpec {
  state: 'hidden' | 'revealed' | 'flag' | 'mine';
  num?: number;
  ring?: 'amber' | 'teal' | 'safe' | 'mine' | 'shared' | 'conflict';
  draft?: 'mine' | 'safe';
  badge?: string;
  tap?: boolean;
  dim?: boolean;
  shimmer?: boolean;
}

interface LessonFrame {
  stepLabel: string;
  caption: string;
  formula?: {
    text: string;
    tone: 'amber' | 'teal' | 'safe' | 'mine';
  };
  hudMinesLeft?: number;
  hudPulse?: boolean;
  cells: MiniCellSpec[];
}

interface AnimatedLesson {
  id: string;
  badge: string;
  shortTitle: string;
  title: string;
  summary: string;
  tip: string;
  cols: number;
  frames: LessonFrame[];
}

const MiniTile: React.FC<{ spec: MiniCellSpec }> = ({ spec }) => {
  const ringStyle: React.CSSProperties =
    spec.ring === 'amber'
      ? {
          boxShadow: '0 0 0 2.5px var(--accent-amber), 0 0 0 5px var(--accent-amber-soft)',
          zIndex: 4,
        }
      : spec.ring === 'teal'
        ? {
            boxShadow: '0 0 0 2.5px var(--accent-teal), 0 0 0 5px var(--accent-teal-soft)',
            zIndex: 4,
          }
        : spec.ring === 'safe'
          ? {
              backgroundColor: 'var(--accent-safe-soft)',
              boxShadow: '0 0 0 2.5px var(--accent-safe)',
              zIndex: 4,
            }
          : spec.ring === 'mine'
            ? {
                backgroundColor: 'var(--accent-mine-soft)',
                boxShadow: '0 0 0 2.5px var(--accent-mine)',
                zIndex: 4,
              }
            : spec.ring === 'conflict'
              ? {
                  backgroundColor: 'var(--accent-mine-soft)',
                  boxShadow: '0 0 0 2.5px var(--accent-mine), 0 0 0 5px var(--accent-mine-soft)',
                  zIndex: 5,
                }
              : spec.ring === 'shared'
                ? {
                    outline: '2px dashed var(--accent-amber)',
                    outlineOffset: '-3px',
                    zIndex: 3,
                  }
                : {};

  const draftClass =
    spec.draft === 'mine' ? 'tile-draft-mine' : spec.draft === 'safe' ? 'tile-draft-safe' : '';

  return (
    <div
      className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center font-extrabold text-base sm:text-lg tabular-nums transition-all duration-300 ${
        spec.state === 'revealed' ? 'tile-revealed' : 'tile-unrevealed'
      } ${draftClass} ${spec.dim ? 'opacity-45' : ''} ${
        spec.shimmer ? 'tile-win-shimmer' : ''
      } ${spec.ring === 'conflict' ? 'tile-draft-conflict' : ''}`}
      style={ringStyle}
    >
      {spec.state === 'revealed' && spec.num ? (
        <span className={`num-${spec.num}`}>{spec.num}</span>
      ) : spec.state === 'flag' ? (
        <span className="flag-pop flex items-center justify-center">
          <CeramicFlagIcon className="w-7 h-7 sm:w-8 sm:h-8" />
        </span>
      ) : spec.state === 'mine' ? (
        <span className="flag-pop flex items-center justify-center">
          <CeramicMineIcon className="w-7 h-7 sm:w-8 sm:h-8" />
        </span>
      ) : spec.draft === 'mine' ? (
        <span className="text-base font-black" style={{ color: 'var(--accent-amber)' }}>
          ✕
        </span>
      ) : spec.draft === 'safe' ? (
        <span className="text-base font-black" style={{ color: 'var(--accent-teal)' }}>
          ○
        </span>
      ) : spec.ring === 'safe' ? (
        <span
          className="w-2.5 h-2.5 rounded-full"
          style={{ backgroundColor: 'var(--accent-safe)' }}
        />
      ) : null}

      {/* Corner badge (A / B / ★) */}
      {spec.badge && (
        <span
          aria-hidden="true"
          className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full flex items-center justify-center text-[9px] font-black text-white shadow-sm"
          style={{
            backgroundColor: spec.ring === 'teal' ? 'var(--accent-teal)' : 'var(--accent-amber)',
          }}
        >
          {spec.badge}
        </span>
      )}

      {/* Animated Tap / Click Ripple Indicator */}
      {spec.tap && (
        <span
          aria-hidden="true"
          className="guide-tap-ring absolute inset-1 rounded-full border-2 pointer-events-none"
          style={{ borderColor: 'var(--accent-amber)' }}
        />
      )}
    </div>
  );
};

// Track 1: 扫雷玩法入门（3 节动画课）
const BASICS_LESSONS: AnimatedLesson[] = [
  {
    id: 'basic-goal',
    badge: '入门 1 · 游戏目标',
    shortTitle: '开局与过关',
    title: '找出所有安全瓷砖，绕开地雷就胜利！',
    summary:
      '棋盘下藏着几颗小地雷。第一下点击保证安全，还会自动炸开一片安全空地；把确定是雷的格子插上小红旗，翻完所有安全格就通关啦！',
    tip: '安心玩：本游戏默认「无猜模式」，第一下绝对不会踩雷，整盘都可以靠逻辑推通！',
    cols: 4,
    frames: [
      {
        stepLabel: '1. 安全开局',
        caption: '点击棋盘任意一块瓷砖开局——第一下 100% 保证安全！',
        cells: [
          { state: 'hidden' },
          { state: 'hidden' },
          { state: 'hidden' },
          { state: 'hidden' },
          { state: 'hidden' },
          { state: 'hidden', ring: 'amber', tap: true },
          { state: 'hidden' },
          { state: 'hidden' },
          { state: 'hidden' },
          { state: 'hidden' },
          { state: 'hidden' },
          { state: 'hidden' },
        ],
      },
      {
        stepLabel: '2. 展开空地',
        caption: '空白区自动连片翻开，边缘露出帮我们找雷的数字线索！',
        cells: [
          { state: 'hidden' },
          { state: 'revealed', num: 1 },
          { state: 'revealed' },
          { state: 'revealed' },
          { state: 'revealed', num: 1 },
          { state: 'revealed', num: 1 },
          { state: 'revealed', num: 1 },
          { state: 'revealed', num: 1 },
          { state: 'revealed' },
          { state: 'revealed' },
          { state: 'revealed', num: 1 },
          { state: 'hidden' },
        ],
      },
      {
        stepLabel: '3. 插旗标雷',
        caption: '推算出左上角和右下角藏着地雷，给它们插上小红旗做记号！',
        cells: [
          { state: 'flag', ring: 'mine' },
          { state: 'revealed', num: 1 },
          { state: 'revealed' },
          { state: 'revealed' },
          { state: 'revealed', num: 1 },
          { state: 'revealed', num: 1 },
          { state: 'revealed', num: 1 },
          { state: 'revealed', num: 1 },
          { state: 'revealed' },
          { state: 'revealed' },
          { state: 'revealed', num: 1 },
          { state: 'flag', ring: 'mine' },
        ],
      },
      {
        stepLabel: '4. 全盘通关',
        caption: '所有安全格都已翻开、所有地雷都已标出——小侦探大获全胜！',
        formula: { text: '🎉 翻开全部安全格 = 胜利通关！', tone: 'safe' },
        cells: [
          { state: 'flag' },
          { state: 'revealed', num: 1, shimmer: true },
          { state: 'revealed', shimmer: true },
          { state: 'revealed', shimmer: true },
          { state: 'revealed', num: 1, shimmer: true },
          { state: 'revealed', num: 1, shimmer: true },
          { state: 'revealed', num: 1, shimmer: true },
          { state: 'revealed', num: 1, shimmer: true },
          { state: 'revealed', shimmer: true },
          { state: 'revealed', shimmer: true },
          { state: 'revealed', num: 1, shimmer: true },
          { state: 'flag' },
        ],
      },
    ],
  },
  {
    id: 'basic-numbers',
    badge: '入门 2 · 认识数字',
    shortTitle: '九宫格秘密',
    title: '每个数字都是雷达：告诉你周围 8 格藏了几颗雷',
    summary:
      '把一个数字放中间，它上、下、左、右加上 4 个斜角一共有 8 个邻居（组成 3×3 九宫格）。数字是几，这 8 格里就恰好藏着几颗雷。',
    tip: '儿童模式专属帮手：玩的时候把鼠标停在任意数字上，它周围的未知格会柔和亮起，顶部还会自动帮你心算！',
    cols: 3,
    frames: [
      {
        stepLabel: '1. 锁定中心',
        caption: '先看正中间亮起的数字 2：它正在向周围发出“找雷雷达”！',
        cells: [
          { state: 'hidden', dim: true },
          { state: 'hidden', dim: true },
          { state: 'hidden', dim: true },
          { state: 'hidden', dim: true },
          { state: 'revealed', num: 2, ring: 'amber', badge: '★' },
          { state: 'hidden', dim: true },
          { state: 'hidden', dim: true },
          { state: 'hidden', dim: true },
          { state: 'hidden', dim: true },
        ],
      },
      {
        stepLabel: '2. 扫描 8 格',
        caption: '上、下、左、右加上四个斜角，这 8 个虚线邻居都归数字 2 管！',
        cells: [
          { state: 'hidden', ring: 'shared' },
          { state: 'hidden', ring: 'shared' },
          { state: 'hidden', ring: 'shared' },
          { state: 'hidden', ring: 'shared' },
          { state: 'revealed', num: 2, ring: 'amber' },
          { state: 'hidden', ring: 'shared' },
          { state: 'hidden', ring: 'shared' },
          { state: 'hidden', ring: 'shared' },
          { state: 'hidden', ring: 'shared' },
        ],
      },
      {
        stepLabel: '3. 恰好 2 雷',
        caption: '因为中间是 2，所以这 8 个格子里不多不少，恰好藏着 2 颗雷！',
        formula: { text: '数字 2 → 周围 8 格里藏着 2 颗雷', tone: 'amber' },
        cells: [
          { state: 'mine', ring: 'mine' },
          { state: 'hidden', ring: 'shared' },
          { state: 'hidden', ring: 'shared' },
          { state: 'hidden', ring: 'shared' },
          { state: 'revealed', num: 2, ring: 'amber' },
          { state: 'hidden', ring: 'shared' },
          { state: 'hidden', ring: 'shared' },
          { state: 'hidden', ring: 'shared' },
          { state: 'mine', ring: 'mine' },
        ],
      },
      {
        stepLabel: '4. 其余安全',
        caption: '2 颗雷之外，剩下的 6 个绿圈邻居全都是安全的！',
        formula: { text: '8 个邻居 − 2 颗雷 = 6 个安全格', tone: 'safe' },
        cells: [
          { state: 'mine', ring: 'mine' },
          { state: 'hidden', ring: 'safe' },
          { state: 'hidden', ring: 'safe' },
          { state: 'hidden', ring: 'safe' },
          { state: 'revealed', num: 2, ring: 'amber' },
          { state: 'hidden', ring: 'safe' },
          { state: 'hidden', ring: 'safe' },
          { state: 'hidden', ring: 'safe' },
          { state: 'mine', ring: 'mine' },
        ],
      },
    ],
  },
  {
    id: 'basic-controls',
    badge: '入门 3 · 顺手操作',
    shortTitle: '翻开/插旗/快开',
    title: '学会这 3 个动作，桌面和平板都顺手',
    summary:
      '左键（或「翻开」模式）翻安全格；右键（或「插旗」模式 / 触屏长按）插红旗；当数字旁边的红旗插满后，直接点一下那个数字就能一键快开！',
    tip: '小提示：插上小红旗的格子会被锁住保护起来，不小心点到也不会炸哦！',
    cols: 3,
    frames: [
      {
        stepLabel: '1. 点击翻格',
        caption: '左键（或翻开模式）轻点确定安全的瓷砖，翻出里面的数字。',
        cells: [
          { state: 'hidden' },
          { state: 'hidden' },
          { state: 'hidden' },
          { state: 'hidden' },
          { state: 'revealed', num: 1, ring: 'amber', tap: true },
          { state: 'revealed' },
          { state: 'revealed' },
          { state: 'revealed' },
          { state: 'revealed' },
        ],
      },
      {
        stepLabel: '2. 插小红旗',
        caption: '右键（或切到「插旗」/ 长按）给确定是雷的格子插上小红旗！',
        cells: [
          { state: 'flag', ring: 'mine', tap: true },
          { state: 'hidden' },
          { state: 'hidden' },
          { state: 'hidden' },
          { state: 'revealed', num: 1 },
          { state: 'revealed' },
          { state: 'revealed' },
          { state: 'revealed' },
          { state: 'revealed' },
        ],
      },
      {
        stepLabel: '3. 点数字快开',
        caption: '数字 1 旁边已经插满 1 面旗啦！直接点一下中间这个数字 1……',
        formula: { text: '红旗已满 → 直接点击数字 1 一键快开！', tone: 'teal' },
        cells: [
          { state: 'flag' },
          { state: 'hidden', ring: 'safe' },
          { state: 'hidden', ring: 'safe' },
          { state: 'hidden', ring: 'safe' },
          { state: 'revealed', num: 1, ring: 'teal', tap: true },
          { state: 'revealed' },
          { state: 'revealed' },
          { state: 'revealed' },
          { state: 'revealed' },
        ],
      },
      {
        stepLabel: '4. 嗖地全开',
        caption: '周围剩下的安全格一次全部自动翻开，既快又不容易点错！',
        cells: [
          { state: 'flag' },
          { state: 'revealed', num: 1, shimmer: true },
          { state: 'revealed', shimmer: true },
          { state: 'revealed', num: 1, shimmer: true },
          { state: 'revealed', num: 1 },
          { state: 'revealed' },
          { state: 'revealed' },
          { state: 'revealed' },
          { state: 'revealed' },
        ],
      },
    ],
  },
];

// Track 2: 扫雷推理学问（5 节动画思维课）
const REASONING_LESSONS: AnimatedLesson[] = [
  {
    id: 'reason-scan',
    badge: '思维 1 · 拒绝乱点',
    shortTitle: '四步巡盘法',
    title: '高手从不蒙猜！按「找边角 → 插旗 → 连锁」有序推理',
    summary:
      '面对一大片数字不知道从哪下手？别乱点！先专门扫描“拐角和边界”里未知格最少的数字，插好 1 面旗，往往就能像多米诺骨牌一样一路推下去！',
    tip: '玩大棋盘时如果视觉迷路了，点一下「探照灯提示」，小猫头鹰会只给你照亮起手数字，把破案乐趣留给你自己！',
    cols: 4,
    frames: [
      {
        stepLabel: '1. 找边角',
        caption: '先别看中间乱糟糟的数字，一眼盯住拐角只剩 1 个未知格的数字 1！',
        cells: [
          { state: 'hidden', ring: 'shared' },
          { state: 'revealed', num: 1, dim: true },
          { state: 'hidden', dim: true },
          { state: 'hidden', dim: true },
          { state: 'revealed', num: 1, ring: 'amber', badge: '★' },
          { state: 'revealed', num: 1, dim: true },
          { state: 'revealed', num: 1, dim: true },
          { state: 'revealed', num: 1, dim: true },
          { state: 'revealed', dim: true },
          { state: 'revealed', dim: true },
          { state: 'revealed', dim: true },
          { state: 'revealed', dim: true },
        ],
      },
      {
        stepLabel: '2. 锁第一雷',
        caption: '拐角的 1 周围只剩左上角 1 格 → 100% 是雷，先插稳第一面红旗！',
        cells: [
          { state: 'flag', ring: 'mine', tap: true },
          { state: 'revealed', num: 1 },
          { state: 'hidden' },
          { state: 'hidden' },
          { state: 'revealed', num: 1, ring: 'amber' },
          { state: 'revealed', num: 1 },
          { state: 'revealed', num: 1 },
          { state: 'revealed', num: 1 },
          { state: 'revealed' },
          { state: 'revealed' },
          { state: 'revealed' },
          { state: 'revealed' },
        ],
      },
      {
        stepLabel: '3. 连锁打开',
        caption: '这面新红旗立刻让旁边的 1 也凑齐了雷！它右上方的未知格必安全！',
        formula: { text: '1 面新红旗 → 触发旁边数字连锁变安全！', tone: 'safe' },
        cells: [
          { state: 'flag' },
          { state: 'revealed', num: 1, ring: 'teal' },
          { state: 'hidden', ring: 'safe', tap: true },
          { state: 'hidden' },
          { state: 'revealed', num: 1 },
          { state: 'revealed', num: 1 },
          { state: 'revealed', num: 1 },
          { state: 'revealed', num: 1 },
          { state: 'revealed' },
          { state: 'revealed' },
          { state: 'revealed' },
          { state: 'revealed' },
        ],
      },
      {
        stepLabel: '4. 滚雪球推进',
        caption: '翻开新格后又露出新线索（这里顺手锁出最右边的雷），像多米诺骨牌一路推通！',
        cells: [
          { state: 'flag' },
          { state: 'revealed', num: 1 },
          { state: 'revealed', num: 1, shimmer: true },
          { state: 'flag', ring: 'mine' },
          { state: 'revealed', num: 1 },
          { state: 'revealed', num: 1 },
          { state: 'revealed', num: 1 },
          { state: 'revealed', num: 1 },
          { state: 'revealed' },
          { state: 'revealed' },
          { state: 'revealed' },
          { state: 'revealed' },
        ],
      },
    ],
  },
  {
    id: 'reason-l1',
    badge: '思维 2 · 基础双招',
    shortTitle: '数满与标满',
    title: '「数满必雷」配「标满安全」，解决 80% 的局面',
    summary:
      '这是扫雷最核心的一对基本功：缺几颗雷刚好剩几格 → 全插旗；红旗数已经等于数字本身 → 剩下的未知邻居全部安全！',
    tip: '小口诀：先找“差几颗 = 剩几格”插旗，再找“旗已满”翻安全格，两招交替用！',
    cols: 4,
    frames: [
      {
        stepLabel: '1. 数满必雷',
        caption: '看琥珀圈的数字 2：它还差 2 颗雷，而周围刚好只剩下 2 个未知格！',
        formula: { text: '还差 2 颗雷 = 只剩 2 格 → 全都是雷！', tone: 'mine' },
        cells: [
          { state: 'hidden', ring: 'mine' },
          { state: 'hidden', ring: 'mine' },
          { state: 'hidden' },
          { state: 'revealed' },
          { state: 'revealed', num: 2, ring: 'amber' },
          { state: 'revealed', num: 2 },
          { state: 'revealed', num: 1 },
          { state: 'revealed' },
        ],
      },
      {
        stepLabel: '2. 插满红旗',
        caption: '一格都不能少！把这两格都稳稳插上小红旗。',
        cells: [
          { state: 'flag', ring: 'mine' },
          { state: 'flag', ring: 'mine' },
          { state: 'hidden' },
          { state: 'revealed' },
          { state: 'revealed', num: 2 },
          { state: 'revealed', num: 2 },
          { state: 'revealed', num: 1 },
          { state: 'revealed' },
        ],
      },
      {
        stepLabel: '3. 标满安全',
        caption: '接着看青蓝圈的数字 2：它身边已经挨着 2 面红旗，雷找齐啦！',
        formula: { text: '数字 2 − 已插 2 旗 = 剩 0 雷 → 绿圈安全！', tone: 'safe' },
        cells: [
          { state: 'flag' },
          { state: 'flag' },
          { state: 'hidden', ring: 'safe', tap: true },
          { state: 'revealed' },
          { state: 'revealed', num: 2 },
          { state: 'revealed', num: 2, ring: 'teal' },
          { state: 'revealed', num: 1 },
          { state: 'revealed' },
        ],
      },
      {
        stepLabel: '4. 放心翻开',
        caption: '翻开绿圈安全格，零风险拿下一城！',
        cells: [
          { state: 'flag' },
          { state: 'flag' },
          { state: 'revealed', num: 1, shimmer: true },
          { state: 'revealed' },
          { state: 'revealed', num: 2 },
          { state: 'revealed', num: 2 },
          { state: 'revealed', num: 1 },
          { state: 'revealed' },
        ],
      },
    ],
  },
  {
    id: 'reason-l2',
    badge: '思维 3 · 对比减法',
    shortTitle: '1-2 减法定律',
    title: '单个数字推不动？把两个邻居放一起做「减法」！',
    summary:
      '很多孩子卡在 1-2 阵型，因为单独看 1 或 2 都确定不了雷在哪。但把它们共用的格子划成“公共区”，用大数字减去小数字，答案立刻现形！',
    tip: '这也是小学数学的「集合相减」思想！去推理道馆第 5～8 关可以专门练熟 1-2、1-1 和 2-3 变身！',
    cols: 4,
    frames: [
      {
        stepLabel: '1. 黄金搭档',
        caption: '单看 1（2格藏1雷）或 2（3格藏2雷）都推不出？把 A 和 B 放在一起比！',
        cells: [
          { state: 'hidden' },
          { state: 'hidden' },
          { state: 'hidden' },
          { state: 'hidden', dim: true },
          { state: 'revealed', num: 1, ring: 'amber', badge: 'A' },
          { state: 'revealed', num: 2, ring: 'teal', badge: 'B' },
          { state: 'revealed', num: 2, dim: true },
          { state: 'revealed', num: 1, dim: true },
        ],
      },
      {
        stepLabel: '2. 圈公共区',
        caption: '看虚线公共区：这 2 格正好是搭档 A（数字 1）的全部未知邻居，所以里面恰有 1 颗雷！',
        formula: { text: '虚线公共区（2 格）里恰好藏着 1 颗雷', tone: 'amber' },
        cells: [
          { state: 'hidden', ring: 'shared' },
          { state: 'hidden', ring: 'shared' },
          { state: 'hidden' },
          { state: 'hidden', dim: true },
          { state: 'revealed', num: 1, ring: 'amber', badge: 'A' },
          { state: 'revealed', num: 2, ring: 'teal', badge: 'B' },
          { state: 'revealed', num: 2, dim: true },
          { state: 'revealed', num: 1, dim: true },
        ],
      },
      {
        stepLabel: '3. 做减法！',
        caption: '搭档 B（数字 2）一共要 2 颗雷，减掉公共区的 1 颗雷，右上角独有格必是第 2 颗雷！',
        formula: { text: '青蓝 2 − 公共区 1 雷 = 独有格必有 1 雷！', tone: 'mine' },
        cells: [
          { state: 'hidden', ring: 'shared' },
          { state: 'hidden', ring: 'shared' },
          { state: 'hidden', ring: 'mine', tap: true },
          { state: 'hidden', dim: true },
          { state: 'revealed', num: 1, ring: 'amber', badge: 'A' },
          { state: 'revealed', num: 2, ring: 'teal', badge: 'B' },
          { state: 'revealed', num: 2, dim: true },
          { state: 'revealed', num: 1, dim: true },
        ],
      },
      {
        stepLabel: '4. 锁定破局',
        caption: '给右上独有格插上小红旗！接下来顺着左右两侧就能轻松推通整条防线！',
        cells: [
          { state: 'hidden' },
          { state: 'hidden' },
          { state: 'flag', ring: 'mine' },
          { state: 'hidden' },
          { state: 'revealed', num: 1 },
          { state: 'revealed', num: 2 },
          { state: 'revealed', num: 2 },
          { state: 'revealed', num: 1 },
        ],
      },
    ],
  },
  {
    id: 'reason-l3-contradiction',
    badge: '思维 4 · 反证法',
    shortTitle: '假设反证法',
    title: '用「✏️ 铅笔草稿」先假设、看撞车，学会数学家的反证法！',
    summary:
      '如果多个数字连在一起记不住，千万别硬憋在脑子里！切到「✏️ 草稿」大胆假设某一格是雷（✕）或安全（○），只要推下去导致某个数字“撞车矛盾”，就证明刚才的假设绝对错了！',
    tip: '草稿模式绝不会踩雷，而且不影响「独立推理通关」荣誉——就像做数学题打草稿一样棒！',
    cols: 4,
    frames: [
      {
        stepLabel: '1. 拿不准？',
        caption: '想知道第 1 行第 4 列是不是安全？切到 ✏️ 草稿模式，先反过来假设一下！',
        cells: [
          { state: 'hidden' },
          { state: 'hidden' },
          { state: 'hidden' },
          { state: 'hidden', ring: 'amber', badge: '?' },
          { state: 'revealed', num: 1 },
          { state: 'revealed', num: 2 },
          { state: 'revealed', num: 2 },
          { state: 'revealed', num: 1 },
        ],
      },
      {
        stepLabel: '2. 铅笔试演',
        caption:
          '假如右上角是雷（画 ✕）→ 最右的 1 满雷了，它左边必须安全（画 ○）→ 旁边的 2 只剩前两格，只好全画 ✕！',
        formula: { text: '假设最右格是 ✕ → 顺推迫使左两格全是 ✕', tone: 'teal' },
        cells: [
          { state: 'hidden', draft: 'mine' },
          { state: 'hidden', draft: 'mine' },
          { state: 'hidden', draft: 'safe' },
          { state: 'hidden', draft: 'mine' },
          { state: 'revealed', num: 1 },
          { state: 'revealed', num: 2 },
          { state: 'revealed', num: 2 },
          { state: 'revealed', num: 1 },
        ],
      },
      {
        stepLabel: '3. 发现撞车！',
        caption:
          '⚡ 撞车啦！最左边的数字 1 旁边居然挤了 2 个 ✕，完全装不下！说明开头的假设不成立！',
        formula: { text: '⚡ 数字 1 装不下 2 颗雷 → 假设矛盾！', tone: 'mine' },
        cells: [
          { state: 'hidden', draft: 'mine' },
          { state: 'hidden', draft: 'mine' },
          { state: 'hidden', draft: 'safe' },
          { state: 'hidden', draft: 'mine' },
          { state: 'revealed', num: 1, ring: 'conflict' },
          { state: 'revealed', num: 2 },
          { state: 'revealed', num: 2 },
          { state: 'revealed', num: 1 },
        ],
      },
      {
        stepLabel: '4. 证明安全',
        caption: '既然假设右上角是雷会撞车，就 100% 证明右上角一定安全！清空草稿放心点开它！',
        formula: { text: '假设为雷会矛盾 → 100% 必安全！', tone: 'safe' },
        cells: [
          { state: 'hidden' },
          { state: 'hidden' },
          { state: 'hidden' },
          { state: 'hidden', ring: 'safe', tap: true },
          { state: 'revealed', num: 1 },
          { state: 'revealed', num: 2 },
          { state: 'revealed', num: 2 },
          { state: 'revealed', num: 1 },
        ],
      },
    ],
  },
  {
    id: 'reason-l3-global',
    badge: '思维 5 · 全局算账',
    shortTitle: '看剩余雷数',
    title: '没有数字提示了？抬头看看顶部的「剩余雷数」！',
    summary:
      '到了残局阶段，有时会遇到被红旗围死的孤岛格子，旁边没有任何数字。别慌——抬头看顶部大大的「剩余雷数」，用整盘总雷数来算最后一笔账！',
    tip: '去推理道馆第 9 关「抬头看剩余雷数」，亲自体验一次用总雷数一锤定音的爽感吧！',
    cols: 4,
    frames: [
      {
        stepLabel: '1. 遇到盲区',
        caption: '右上角 2 个格子被小红旗团团围住，旁边没有任何数字能看到它们！',
        hudMinesLeft: 0,
        cells: [
          { state: 'revealed', num: 2 },
          { state: 'flag' },
          { state: 'hidden', ring: 'shared' },
          { state: 'hidden', ring: 'shared' },
          { state: 'revealed', num: 2 },
          { state: 'flag' },
          { state: 'flag' },
          { state: 'flag' },
          { state: 'revealed', num: 1 },
          { state: 'revealed', num: 2 },
          { state: 'revealed', num: 3 },
          { state: 'revealed', num: 2 },
        ],
      },
      {
        stepLabel: '2. 抬头看总数',
        caption: '抬头看顶部的剩余雷数：一共 4 颗雷，已经插好 4 面旗，剩余雷数变成 0 啦！',
        hudMinesLeft: 0,
        hudPulse: true,
        formula: { text: '总雷 4 − 已插 4 旗 = 剩余 0 颗雷！', tone: 'amber' },
        cells: [
          { state: 'revealed', num: 2, dim: true },
          { state: 'flag' },
          { state: 'hidden', ring: 'shared' },
          { state: 'hidden', ring: 'shared' },
          { state: 'revealed', num: 2, dim: true },
          { state: 'flag' },
          { state: 'flag' },
          { state: 'flag' },
          { state: 'revealed', num: 1, dim: true },
          { state: 'revealed', num: 2, dim: true },
          { state: 'revealed', num: 3, dim: true },
          { state: 'revealed', num: 2, dim: true },
        ],
      },
      {
        stepLabel: '3. 盲区全安全',
        caption: '既然一颗雷都不剩，那被围住的这 2 个盲区格子一定全都安全！',
        hudMinesLeft: 0,
        cells: [
          { state: 'revealed', num: 2 },
          { state: 'flag' },
          { state: 'hidden', ring: 'safe', tap: true },
          { state: 'hidden', ring: 'safe', tap: true },
          { state: 'revealed', num: 2 },
          { state: 'flag' },
          { state: 'flag' },
          { state: 'flag' },
          { state: 'revealed', num: 1 },
          { state: 'revealed', num: 2 },
          { state: 'revealed', num: 3 },
          { state: 'revealed', num: 2 },
        ],
      },
      {
        stepLabel: '4. 一锤定音',
        caption: '大胆翻开最后 2 格，不靠运气、纯靠逻辑通关！',
        hudMinesLeft: 0,
        formula: { text: '🎉 学会这 5 招，你就是扫雷小侦探！', tone: 'safe' },
        cells: [
          { state: 'revealed', num: 2 },
          { state: 'flag' },
          { state: 'revealed', num: 4, shimmer: true },
          { state: 'revealed', num: 2, shimmer: true },
          { state: 'revealed', num: 2 },
          { state: 'flag' },
          { state: 'flag' },
          { state: 'flag' },
          { state: 'revealed', num: 1 },
          { state: 'revealed', num: 2 },
          { state: 'revealed', num: 3 },
          { state: 'revealed', num: 2 },
        ],
      },
    ],
  },
];

const FRAME_DURATION_MS = 2300;

export const GuideModal: React.FC<GuideModalProps> = ({ open, onClose, onOpenDojo }) => {
  const [track, setTrack] = useState<GuideTrackId>('basics');
  const [lessonIndex, setLessonIndex] = useState(0);
  const [frameIndex, setFrameIndex] = useState(0);
  const [playing, setPlaying] = useState(true);

  const lessons = track === 'basics' ? BASICS_LESSONS : REASONING_LESSONS;
  const lesson = lessons[lessonIndex] ?? lessons[0];
  const frame = lesson.frames[frameIndex] ?? lesson.frames[0];

  // Respect prefers-reduced-motion on initial open
  useEffect(() => {
    if (!open) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setPlaying(false);
    } else {
      setPlaying(true);
    }
    setFrameIndex(0);
  }, [open]);

  // Reset frame when switching track or lesson
  useEffect(() => {
    if (track && lessonIndex >= 0) {
      setFrameIndex(0);
    }
  }, [track, lessonIndex]);

  // Smooth auto-play animation loop
  useEffect(() => {
    if (!open || !playing || !lesson.id) return;
    const timer = setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % lesson.frames.length);
    }, FRAME_DURATION_MS);
    return () => clearInterval(timer);
  }, [open, playing, lesson.frames.length, lesson.id]);

  if (!open) return null;

  const isLastLessonInTrack = lessonIndex === lessons.length - 1;

  const handleSwitchTrack = (nextTrack: GuideTrackId) => {
    if (nextTrack === track) return;
    setTrack(nextTrack);
    setLessonIndex(0);
    setFrameIndex(0);
    setPlaying(true);
  };

  const formulaToneStyle = (tone: 'amber' | 'teal' | 'safe' | 'mine'): React.CSSProperties => {
    if (tone === 'teal') {
      return { backgroundColor: 'var(--accent-teal-soft)', color: 'var(--accent-teal)' };
    }
    if (tone === 'safe') {
      return { backgroundColor: 'var(--accent-safe-soft)', color: 'var(--accent-safe)' };
    }
    if (tone === 'mine') {
      return { backgroundColor: 'var(--accent-mine-soft)', color: 'var(--accent-mine)' };
    }
    return { backgroundColor: 'var(--accent-amber-soft)', color: 'var(--accent-amber)' };
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <button
        type="button"
        aria-label="关闭小课堂"
        tabIndex={-1}
        onClick={onClose}
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px] cursor-default"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="小猫头鹰互动小课堂"
        className="relative z-10 ceramic-card w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl p-4 sm:p-6 flex flex-col gap-4"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <CoachOwlAvatar
              mood={isLastLessonInTrack && track === 'reasoning' ? 'win' : 'think'}
              className="w-12 h-12"
            />
            <div>
              <h2 className="text-base sm:text-lg font-extrabold leading-tight">
                小猫头鹰动画小课堂
              </h2>
              <p className="text-[11px] sm:text-xs" style={{ color: 'var(--text-muted)' }}>
                看懂规则 + 学会推理方法，告别盲目乱点！
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-[var(--bg-surface-hover)] cursor-pointer shrink-0"
            style={{ color: 'var(--text-muted)' }}
            aria-label="关闭小课堂"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Two Main Chapters Tab Switch */}
        <div
          role="tablist"
          aria-label="小课堂篇章切换"
          className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl"
          style={{
            backgroundColor: 'var(--bg-tray)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={track === 'basics'}
            onClick={() => handleSwitchTrack('basics')}
            className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              track === 'basics' ? 'ceramic-btn' : ''
            }`}
            style={{
              color: track === 'basics' ? 'var(--accent-amber)' : 'var(--text-secondary)',
            }}
          >
            <BookOpen className="w-4 h-4" />
            <span>扫雷玩法入门</span>
            <span className="text-[10px] opacity-75">({BASICS_LESSONS.length}课)</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={track === 'reasoning'}
            onClick={() => handleSwitchTrack('reasoning')}
            className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              track === 'reasoning' ? 'ceramic-btn' : ''
            }`}
            style={{
              color: track === 'reasoning' ? 'var(--accent-teal)' : 'var(--text-secondary)',
            }}
          >
            <Brain className="w-4 h-4" />
            <span>扫雷推理学问</span>
            <span className="text-[10px] opacity-75">({REASONING_LESSONS.length}课)</span>
          </button>
        </div>

        {/* Lesson Pills within active chapter */}
        <div className="flex flex-wrap items-center gap-1.5">
          {lessons.map((item, idx) => {
            const active = idx === lessonIndex;
            const accent = track === 'basics' ? 'var(--accent-amber)' : 'var(--accent-teal)';
            const accentSoft =
              track === 'basics' ? 'var(--accent-amber-soft)' : 'var(--accent-teal-soft)';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setLessonIndex(idx)}
                className="px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-all"
                style={{
                  backgroundColor: active ? accentSoft : 'var(--bg-canvas)',
                  color: active ? accent : 'var(--text-muted)',
                  border: `1px solid ${active ? accent : 'var(--border-subtle)'}`,
                }}
              >
                {idx + 1}. {item.shortTitle}
              </button>
            );
          })}
        </div>

        {/* Lesson Title & Summary */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
              style={{
                backgroundColor:
                  track === 'basics' ? 'var(--accent-amber-soft)' : 'var(--accent-teal-soft)',
                color: track === 'basics' ? 'var(--accent-amber)' : 'var(--accent-teal)',
              }}
            >
              {lesson.badge}
            </span>
            <h3 className="text-sm sm:text-base font-extrabold leading-snug">{lesson.title}</h3>
          </div>
          <p
            className="text-xs sm:text-[13px] leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            {lesson.summary}
          </p>
        </div>

        {/* Live Animated Mini-Theater Stage */}
        <div
          className="rounded-2xl p-4 flex flex-col items-center gap-3"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          {/* Optional Mini HUD (for Global Mine Count lesson) */}
          {frame.hudMinesLeft !== undefined && (
            <div
              className={`inline-flex items-center gap-2 px-3 py-1 rounded-xl text-xs font-extrabold tabular-nums transition-all ${
                frame.hudPulse ? 'counter-pop' : ''
              }`}
              style={{
                backgroundColor: frame.hudPulse ? 'var(--accent-amber-soft)' : 'var(--bg-surface)',
                color: frame.hudPulse ? 'var(--accent-amber)' : 'var(--text-primary)',
                border: `1.5px solid ${
                  frame.hudPulse ? 'var(--accent-amber)' : 'var(--border-subtle)'
                }`,
              }}
            >
              <CeramicMineIcon className="w-4 h-4" />
              <span>顶部剩余雷数：{frame.hudMinesLeft} 颗 / 4</span>
            </div>
          )}

          {/* Animated Ceramic Mini Board */}
          <div
            className="ceramic-tray p-2.5 rounded-2xl inline-grid gap-1.5"
            style={{ gridTemplateColumns: `repeat(${lesson.cols}, minmax(0, 1fr))` }}
          >
            {frame.cells
              .map((spec, pos) => ({
                tileKey: `${lesson.id}-r${Math.floor(pos / lesson.cols)}c${pos % lesson.cols}`,
                spec,
              }))
              .map(({ tileKey, spec }) => (
                <MiniTile key={tileKey} spec={spec} />
              ))}
          </div>

          {/* Optional Live Formula / Key Takeaway Pill */}
          {frame.formula && (
            <div
              key={`${lesson.id}-${frameIndex}-formula`}
              className="guide-frame-caption px-3 py-1 rounded-full text-xs font-extrabold"
              style={formulaToneStyle(frame.formula.tone)}
            >
              {frame.formula.text}
            </div>
          )}

          {/* Synced Step Caption */}
          <p
            key={`${lesson.id}-${frameIndex}-caption`}
            className="guide-frame-caption text-xs sm:text-[13px] font-semibold text-center leading-relaxed max-w-md min-h-[38px] flex items-center justify-center"
            style={{ color: 'var(--text-primary)' }}
          >
            {frame.caption}
          </p>

          {/* Interactive Stepper & Play/Pause Controls */}
          <div className="w-full flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--border-subtle)]">
            <div className="flex flex-wrap items-center gap-1">
              {lesson.frames.map((f, idx) => {
                const isCurrent = idx === frameIndex;
                return (
                  <button
                    key={f.stepLabel}
                    type="button"
                    onClick={() => {
                      setFrameIndex(idx);
                      setPlaying(false);
                    }}
                    className="px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors"
                    style={{
                      backgroundColor: isCurrent
                        ? track === 'basics'
                          ? 'var(--accent-amber-soft)'
                          : 'var(--accent-teal-soft)'
                        : 'transparent',
                      color: isCurrent
                        ? track === 'basics'
                          ? 'var(--accent-amber)'
                          : 'var(--accent-teal)'
                        : 'var(--text-muted)',
                    }}
                  >
                    {f.stepLabel}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 ml-auto">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="ceramic-btn px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
                aria-label={playing ? '暂停动画' : '播放动画'}
              >
                {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{playing ? '暂停' : '播放'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFrameIndex(0);
                  setPlaying(true);
                }}
                className="ceramic-btn p-1.5 rounded-lg cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
                aria-label="重播动画"
                title="从第 1 步重播"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Takeaway Coach Tip */}
        <div
          className="text-xs rounded-xl px-3.5 py-2.5 leading-relaxed flex items-start gap-2"
          style={{
            backgroundColor:
              track === 'basics' ? 'var(--accent-amber-soft)' : 'var(--accent-teal-soft)',
            color: 'var(--text-primary)',
          }}
        >
          <Sparkles
            className="w-4 h-4 shrink-0 mt-0.5"
            style={{
              color: track === 'basics' ? 'var(--accent-amber)' : 'var(--accent-teal)',
            }}
          />
          <span>{lesson.tip}</span>
        </div>

        {/* Footer Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            disabled={lessonIndex === 0 && track === 'basics'}
            onClick={() => {
              if (lessonIndex > 0) {
                setLessonIndex((i) => i - 1);
              } else if (track === 'reasoning') {
                setTrack('basics');
                setLessonIndex(BASICS_LESSONS.length - 1);
              }
            }}
            className="ceramic-btn px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
            上一课
          </button>

          <div className="flex items-center gap-2 ml-auto">
            {onOpenDojo && track === 'reasoning' && (
              <button
                type="button"
                onClick={onOpenDojo}
                className="ceramic-btn px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                style={{ color: 'var(--accent-teal)' }}
              >
                <GraduationCap className="w-4 h-4" />
                去道馆实战练这招
              </button>
            )}

            {!isLastLessonInTrack ? (
              <button
                type="button"
                onClick={() => setLessonIndex((i) => i + 1)}
                className="px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer text-white shadow-sm"
                style={{
                  backgroundColor:
                    track === 'basics' ? 'var(--accent-amber)' : 'var(--accent-teal)',
                }}
              >
                下一课
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : track === 'basics' ? (
              <button
                type="button"
                onClick={() => handleSwitchTrack('reasoning')}
                className="px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer text-white shadow-sm"
                style={{ backgroundColor: 'var(--accent-teal)' }}
              >
                <Brain className="w-4 h-4" />
                进阶：扫雷推理学问 →
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-bold cursor-pointer text-white shadow-sm"
                style={{ backgroundColor: 'var(--accent-safe)' }}
              >
                全学会啦，开始推理！
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
