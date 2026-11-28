import React from 'react';
import {
  BarChart3,
  BookOpen,
  Moon,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DIFFICULTY_ORDER, DIFFICULTY_PRESETS } from '../../engine/presets';
import type { DifficultyId } from '../../engine/types';
import { useGameStore } from '../../state/useGameStore';
import { CeramicFlagIcon } from './Icons';

interface TopBarProps {
  onOpenGuide: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
  onOpenCustom: () => void;
}

function formatTimer(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const TopBar: React.FC<TopBarProps> = ({
  onOpenGuide,
  onOpenStats,
  onOpenSettings,
  onOpenCustom,
}) => {
  const settings = useGameStore((s) => s.settings);
  const board = useGameStore((s) => s.board);
  const elapsedMs = useGameStore((s) => s.elapsedMs);
  const usedHint = useGameStore((s) => s.usedHint);
  const usedUndo = useGameStore((s) => s.usedUndo);
  const generationSlow = useGameStore((s) => s.generationSlow);
  const setDifficulty = useGameStore((s) => s.setDifficulty);
  const newGame = useGameStore((s) => s.newGame);
  const updateSettings = useGameStore((s) => s.updateSettings);

  const remainingMines = board.totalMines - board.flaggedCount;

  const handleSelectDifficulty = (id: DifficultyId) => {
    if (id === 'custom') {
      onOpenCustom();
    } else {
      setDifficulty(id);
    }
  };

  const toggleTheme = () => {
    updateSettings({ theme: settings.theme === 'light' ? 'dark' : 'light' });
  };

  const toggleSound = () => {
    updateSettings({ soundEnabled: !settings.soundEnabled });
  };

  const toggleBoardMode = () => {
    updateSettings({
      boardMode: settings.boardMode === 'no-guess' ? 'classic' : 'no-guess',
    });
  };

  return (
    <header className="w-full max-w-5xl mx-auto px-3 sm:px-6 pt-3 sm:pt-5 pb-2 flex flex-col gap-3">
      {/* Row 1: Brand + Difficulty Selector + Utility Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div
            className="w-9 h-9 rounded-xl ceramic-btn flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <CeramicFlagIcon className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold tracking-tight leading-none">
                扫雷
              </h1>
              <button
                type="button"
                onClick={toggleBoardMode}
                title="点击切换无猜模式与经典随机模式"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer transition-colors"
                style={{
                  backgroundColor:
                    settings.boardMode === 'no-guess'
                      ? 'var(--accent-safe-soft)'
                      : 'var(--accent-amber-soft)',
                  color:
                    settings.boardMode === 'no-guess'
                      ? 'var(--accent-safe)'
                      : 'var(--accent-amber)',
                }}
              >
                <Sparkles className="w-3 h-3" />
                {settings.boardMode === 'no-guess' ? '纯推理无猜' : '经典随机'}
              </button>
            </div>
            <p className="text-[11px] mt-0.5 hidden sm:block" style={{ color: 'var(--text-muted)' }}>
              每一步都能想明白的逻辑训练
            </p>
          </div>
        </div>

        {/* Difficulty Pills */}
        <nav
          aria-label="难度选择"
          className="order-3 sm:order-2 w-full sm:w-auto flex items-center justify-center p-1 rounded-xl"
          style={{
            backgroundColor: 'var(--bg-tray)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          {DIFFICULTY_ORDER.map((id) => {
            const active = settings.difficultyId === id;
            const label = id === 'custom' ? '自定义' : DIFFICULTY_PRESETS[id].label;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectDifficulty(id)}
                className={`flex-1 sm:flex-none px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] font-semibold cursor-pointer transition-all ${
                  active ? 'ceramic-btn' : ''
                }`}
                style={{
                  color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                {label}
              </button>
            );
          })}
        </nav>

        {/* Utility Buttons */}
        <div className="order-2 sm:order-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenGuide}
            className="ceramic-btn h-9 px-2.5 sm:px-3 rounded-xl flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            style={{ color: 'var(--accent-amber)' }}
            title="1 分钟推理小课堂"
          >
            <BookOpen className="w-4 h-4" />
            <span className="hidden md:inline">小课堂</span>
          </button>

          <button
            type="button"
            onClick={onOpenStats}
            className="ceramic-btn w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
            title="成长统计与纪录"
            aria-label="成长统计与纪录"
          >
            <BarChart3 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleSound}
            className="ceramic-btn w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
            style={{
              color: settings.soundEnabled ? 'var(--text-secondary)' : 'var(--text-muted)',
            }}
            title={settings.soundEnabled ? '关闭音效' : '开启音效'}
            aria-label={settings.soundEnabled ? '关闭音效' : '开启音效'}
          >
            {settings.soundEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="ceramic-btn w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
            title={settings.theme === 'light' ? '切换深炭夜间模式' : '切换暖白日间模式'}
            aria-label={settings.theme === 'light' ? '切换深炭夜间模式' : '切换暖白日间模式'}
          >
            {settings.theme === 'light' ? (
              <Moon className="w-4 h-4" />
            ) : (
              <Sun className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="ceramic-btn w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
            title="游戏设置"
            aria-label="游戏设置"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Row 2: Ceramic HUD Strip */}
      <div className="ceramic-card rounded-2xl px-3.5 sm:px-5 py-2.5 flex items-center justify-between gap-3">
        {/* Remaining Mines */}
        <div className="flex items-center gap-2 min-w-[84px]">
          <CeramicFlagIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
          <div className="flex flex-col">
            <span className="text-[10px] leading-none" style={{ color: 'var(--text-muted)' }}>
              剩余雷数
            </span>
            <span
              className="text-base sm:text-lg font-bold tabular-nums leading-tight"
              style={{
                color: remainingMines < 0 ? 'var(--accent-mine)' : 'var(--text-primary)',
              }}
            >
              {remainingMines}
            </span>
          </div>
        </div>

        {/* Center Status / Restart */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => newGame()}
            className="ceramic-btn px-3.5 sm:px-4 h-9 rounded-xl flex items-center gap-1.5 text-xs sm:text-sm font-semibold cursor-pointer"
            title="重新开始一局 (快捷键 R)"
          >
            <RotateCcw
              className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${generationSlow ? 'animate-spin' : ''}`}
              style={{
                color:
                  board.status === 'won'
                    ? 'var(--accent-safe)'
                    : board.status === 'lost'
                      ? 'var(--accent-mine)'
                      : 'var(--accent-amber)',
              }}
            />
            <span>
              {generationSlow
                ? '正在构建无猜盘…'
                : board.status === 'won'
                  ? '过关啦 · 再来一局'
                  : board.status === 'lost'
                    ? '重新开始'
                    : '重开一局'}
            </span>
          </button>

          {(usedHint || usedUndo) && board.status === 'playing' && (
            <span
              className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium"
              style={{
                backgroundColor: 'var(--accent-amber-soft)',
                color: 'var(--accent-amber)',
              }}
            >
              辅导练习中
            </span>
          )}
        </div>

        {/* Timer */}
        <div className="flex items-center justify-end gap-2 min-w-[84px] text-right">
          <div className="flex flex-col items-end">
            <span className="text-[10px] leading-none" style={{ color: 'var(--text-muted)' }}>
              思考用时
            </span>
            <span className="text-base sm:text-lg font-bold tabular-nums leading-tight">
              {formatTimer(elapsedMs)}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
