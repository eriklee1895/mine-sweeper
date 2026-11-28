import React from 'react';
import {
  CheckCircle2,
  Compass,
  Eraser,
  Eye,
  GraduationCap,
  Lightbulb,
  Pencil,
  Pickaxe,
} from 'lucide-react';
import { useGameStore } from '../../state/useGameStore';
import { CeramicFlagIcon } from './Icons';

interface ActionDockProps {
  onOpenDojo?: () => void;
}

export const ActionDock: React.FC<ActionDockProps> = ({ onOpenDojo }) => {
  const boardStatus = useGameStore((s) => s.board.status);
  const isKidsMode = useGameStore((s) => s.settings.experienceMode === 'kids');
  const touchMode = useGameStore((s) => s.touchMode);
  const draftMarks = useGameStore((s) => s.draftMarks);
  const activeHint = useGameStore((s) => s.activeHint);
  const setTouchMode = useGameStore((s) => s.setTouchMode);
  const clearDraftMarks = useGameStore((s) => s.clearDraftMarks);
  const requestHint = useGameStore((s) => s.requestHint);

  const canHint = isKidsMode && boardStatus === 'playing';
  const hintStage = activeHint?.stage ?? 'idle';
  const isSpotlight = hintStage === 'spotlight';
  const isClue = hintStage === 'clue';
  const isReveal = hintStage === 'reveal';
  const draftCount = Object.keys(draftMarks).length;

  return (
    <div className="w-full max-w-2xl mx-auto px-3 sm:px-6 pb-4 flex flex-col items-center gap-2">
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {/* Tactile Reveal <-> Flag Pill Switch */}
        <div
          role="group"
          aria-label="点击操作模式切换"
          className="inline-flex items-center p-1 rounded-2xl"
          style={{
            backgroundColor: 'var(--bg-tray)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <button
            type="button"
            onClick={() => setTouchMode('reveal')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
              touchMode === 'reveal' ? 'ceramic-btn' : ''
            }`}
            style={{
              color: touchMode === 'reveal' ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            <Pickaxe className="w-4 h-4" />
            <span>翻开</span>
          </button>

          <button
            type="button"
            onClick={() => setTouchMode('flag')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
              touchMode === 'flag' ? 'ceramic-btn' : ''
            }`}
            style={{
              color: touchMode === 'flag' ? 'var(--accent-mine)' : 'var(--text-muted)',
            }}
          >
            <CeramicFlagIcon className="w-5 h-5" />
            <span>插旗</span>
          </button>

          {isKidsMode && (
            <button
              type="button"
              onClick={() => setTouchMode('draft')}
              title="铅笔草稿模式（快捷键 P）：点格子假设是雷 ✕ 或安全 ○，绝不踩雷，还能实时检测假设矛盾！"
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
                touchMode === 'draft' ? 'ceramic-btn' : ''
              }`}
              style={{
                color: touchMode === 'draft' ? 'var(--accent-teal)' : 'var(--text-muted)',
              }}
            >
              <Pencil className="w-4 h-4" />
              <span>草稿</span>
            </button>
          )}
        </div>

        {/* Clear Draft Scratchpad Pill (only shown when drafts exist) */}
        {isKidsMode && draftCount > 0 && boardStatus === 'playing' && (
          <button
            type="button"
            onClick={clearDraftMarks}
            title="一键擦除全部草稿假设"
            className="ceramic-btn h-[44px] px-3.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            style={{ color: 'var(--accent-teal)' }}
          >
            <Eraser className="w-4 h-4" />
            <span>清空草稿 ({draftCount})</span>
          </button>
        )}

        {/* Progressive 3-Stage Detective Coach Trigger (Kids Mode) */}
        {isKidsMode && (
          <button
            type="button"
            disabled={!canHint || isReveal}
            onClick={() => requestHint()}
            title="快捷键 H：第 1 次探照灯指路 → 第 2 次思路小问答 → 第 3 次揭晓推导结论"
            className="h-[44px] px-4 sm:px-5 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
            style={{
              backgroundColor: isClue
                ? 'var(--accent-amber)'
                : isSpotlight
                  ? 'var(--accent-teal)'
                  : isReveal
                    ? 'var(--accent-safe-soft)'
                    : 'var(--bg-surface)',
              color: isClue || isSpotlight
                ? '#ffffff'
                : isReveal
                  ? 'var(--accent-safe)'
                  : 'var(--accent-amber)',
              border: `1px solid ${
                isSpotlight
                  ? 'var(--accent-teal)'
                  : isReveal
                    ? 'var(--accent-safe)'
                    : 'var(--accent-amber)'
              }`,
              boxShadow:
                isClue || isSpotlight
                  ? '0 4px 12px var(--accent-amber-soft)'
                  : '0 2px 0 var(--tile-edge)',
            }}
          >
            {isSpotlight ? (
              <>
                <Lightbulb className="w-4 h-4" />
                <span>教我怎么想</span>
              </>
            ) : isClue ? (
              <>
                <Eye className="w-4 h-4" />
                <span>看推导结论</span>
              </>
            ) : isReveal ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>已揭晓结论</span>
              </>
            ) : (
              <>
                <Compass className="w-4 h-4" />
                <span>探照灯提示</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Subtle ergonomic helper caption + Kids Mode Dojo entry on idle */}
      {isKidsMode && boardStatus === 'idle' && onOpenDojo ? (
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
          <span style={{ color: 'var(--text-muted)' }}>
            点击任意一块瓷砖开局，或者
          </span>
          <button
            type="button"
            onClick={onOpenDojo}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold cursor-pointer transition-colors"
            style={{
              backgroundColor: 'var(--accent-teal-soft)',
              color: 'var(--accent-teal)',
            }}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            先去「推理道馆」30 秒练残局 →
          </button>
        </div>
      ) : (
        <p
          className="text-[11px] text-center leading-relaxed"
          style={{ color: 'var(--text-muted)' }}
        >
          {boardStatus === 'idle'
            ? '点击任意一块瓷砖开始——第一下保证安全并打开大片空白'
            : isKidsMode
              ? '悬停数字亮起 3×3 九宫格并显示心算提示 · 点击已标满红旗的数字一键快开 · 触屏长按插旗'
              : '标准模式：左键翻格 · 右键插旗 · 点击已标满数字一键快开 · 快捷键 R 重开'}
        </p>
      )}
    </div>
  );
};
