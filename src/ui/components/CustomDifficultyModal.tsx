import { Grid3X3, X } from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
import { CUSTOM_LIMITS, getMaxMinesForSize } from '../../engine/presets';
import { useGameStore } from '../../state/useGameStore';

interface CustomDifficultyModalProps {
  open: boolean;
  onClose: () => void;
}

export const CustomDifficultyModal: React.FC<CustomDifficultyModalProps> = ({ open, onClose }) => {
  const saved = useGameStore((s) => s.settings.customConfig);
  const setCustomConfig = useGameStore((s) => s.setCustomConfig);

  const [cols, setCols] = useState(saved.cols);
  const [rows, setRows] = useState(saved.rows);
  const [mines, setMines] = useState(saved.mines);

  useEffect(() => {
    if (open) {
      setCols(saved.cols);
      setRows(saved.rows);
      setMines(saved.mines);
    }
  }, [open, saved]);

  if (!open) return null;

  const maxMines = getMaxMinesForSize(cols, rows);
  const safeMines = Math.min(maxMines, Math.max(1, mines));
  const density = ((safeMines / (cols * rows)) * 100).toFixed(1);

  const densityTone =
    Number(density) <= 15
      ? { label: '轻松启蒙', color: 'var(--accent-safe)', bg: 'var(--accent-safe-soft)' }
      : Number(density) <= 22
        ? { label: '均衡推理', color: 'var(--accent-amber)', bg: 'var(--accent-amber-soft)' }
        : { label: '高密度挑战', color: 'var(--accent-mine)', bg: 'var(--accent-mine-soft)' };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomConfig({ cols, rows, mines: safeMines });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="关闭自定义难度弹窗"
        tabIndex={-1}
        onClick={onClose}
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px] cursor-default"
      />
      <form
        role="dialog"
        aria-modal="true"
        aria-label="自定义难度"
        onSubmit={handleSubmit}
        className="relative z-10 ceramic-card w-full max-w-md rounded-3xl p-5 sm:p-6 flex flex-col gap-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Grid3X3 className="w-5 h-5" style={{ color: 'var(--accent-amber)' }} />
            <h2 className="text-base sm:text-lg font-bold">自定义练习盘</h2>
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

        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>宽度（列数）</span>
              <span className="tabular-nums">{cols} 列</span>
            </div>
            <input
              type="range"
              min={CUSTOM_LIMITS.minCols}
              max={CUSTOM_LIMITS.maxCols}
              value={cols}
              onChange={(e) => {
                const nextCols = Number(e.target.value);
                setCols(nextCols);
                setMines((m) => Math.min(m, getMaxMinesForSize(nextCols, rows)));
              }}
              className="accent-[var(--accent-amber)] cursor-pointer"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>高度（行数）</span>
              <span className="tabular-nums">{rows} 行</span>
            </div>
            <input
              type="range"
              min={CUSTOM_LIMITS.minRows}
              max={CUSTOM_LIMITS.maxRows}
              value={rows}
              onChange={(e) => {
                const nextRows = Number(e.target.value);
                setRows(nextRows);
                setMines((m) => Math.min(m, getMaxMinesForSize(cols, nextRows)));
              }}
              className="accent-[var(--accent-amber)] cursor-pointer"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>地雷数量（上限 {maxMines}）</span>
              <span className="tabular-nums">{safeMines} 颗</span>
            </div>
            <input
              type="range"
              min={1}
              max={maxMines}
              value={safeMines}
              onChange={(e) => setMines(Number(e.target.value))}
              className="accent-[var(--accent-amber)] cursor-pointer"
            />
          </label>

          <div
            className="rounded-2xl px-3.5 py-2.5 flex items-center justify-between text-xs"
            style={{ backgroundColor: 'var(--bg-canvas)' }}
          >
            <span style={{ color: 'var(--text-secondary)' }}>
              共 <strong className="tabular-nums">{cols * rows}</strong> 格 · 雷率{' '}
              <strong className="tabular-nums">{density}%</strong>
            </span>
            <span
              className="px-2 py-0.5 rounded-full font-semibold text-[11px]"
              style={{ backgroundColor: densityTone.bg, color: densityTone.color }}
            >
              {densityTone.label}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="ceramic-btn px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
          >
            取消
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--accent-amber)' }}
          >
            开始练习
          </button>
        </div>
      </form>
    </div>
  );
};
