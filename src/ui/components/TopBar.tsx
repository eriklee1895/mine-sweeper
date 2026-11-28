import React, { useMemo } from 'react';
import {
  Award,
  BookOpen,
  Clock,
  GraduationCap,
  Moon,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { evaluateBadges } from '../../engine/badges';
import { DIFFICULTY_ORDER, DIFFICULTY_PRESETS } from '../../engine/presets';
import { RANDOM_ENDGAME_ID, REASONING_PUZZLES } from '../../engine/puzzles';
import type { DifficultyId } from '../../engine/types';
import { useGameStore } from '../../state/useGameStore';
import { CeramicFlagIcon, CeramicMineIcon } from './Icons';

interface TopBarProps {
  onOpenDojo: () => void;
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
  onOpenDojo,
  onOpenGuide,
  onOpenStats,
  onOpenSettings,
  onOpenCustom,
}) => {
  const settings = useGameStore((s) => s.settings);
  const stats = useGameStore((s) => s.stats);
  const coachTechniques = useGameStore((s) => s.coachTechniques);
  const board = useGameStore((s) => s.board);
  const activePuzzleId = useGameStore((s) => s.activePuzzleId);
  const completedPuzzles = useGameStore((s) => s.completedPuzzles);
  const elapsedMs = useGameStore((s) => s.elapsedMs);
  const usedHint = useGameStore((s) => s.usedHint);
  const usedUndo = useGameStore((s) => s.usedUndo);
  const generationSlow = useGameStore((s) => s.generationSlow);
  const setDifficulty = useGameStore((s) => s.setDifficulty);
  const newGame = useGameStore((s) => s.newGame);
  const startPuzzle = useGameStore((s) => s.startPuzzle);
  const startRandomEndgame = useGameStore((s) => s.startRandomEndgame);
  const updateSettings = useGameStore((s) => s.updateSettings);

  const remainingMines = board.totalMines - board.flaggedCount;
  const isKidsMode = settings.experienceMode === 'kids';
  const dojoDoneCount = useMemo(
    () => REASONING_PUZZLES.filter((p) => completedPuzzles.includes(p.id)).length,
    [completedPuzzles],
  );
  const unlockedBadgeCount = useMemo(
    () =>
      evaluateBadges({ stats, coachTechniques, completedPuzzles }).filter((b) => b.unlocked)
        .length,
    [stats, coachTechniques, completedPuzzles],
  );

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

  const toggleExperienceMode = () => {
    updateSettings({
      experienceMode: isKidsMode ? 'standard' : 'kids',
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
            <div className="flex items-center gap-1.5 flex-wrap">
              <h1 className="text-base sm:text-lg font-bold tracking-tight leading-none">
                扫雷
              </h1>
              <button
                type="button"
                onClick={toggleExperienceMode}
                title={
                  isKidsMode
                    ? '当前为儿童推理模式（含九宫格高亮、心算提示、猫头鹰问答与道馆），点击切换为标准经典模式'
                    : '当前为标准经典模式（无提示无撤回，纯净速通），点击切换为儿童推理模式'
                }
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold cursor-pointer transition-colors"
                style={{
                  backgroundColor: isKidsMode
                    ? 'var(--accent-amber-soft)'
                    : 'var(--bg-tray)',
                  color: isKidsMode
                    ? 'var(--accent-amber)'
                    : 'var(--text-secondary)',
                  border: `1px solid ${isKidsMode ? 'var(--accent-amber)' : 'var(--border-subtle)'}`,
                }}
              >
                {isKidsMode ? '儿童模式' : '标准模式'}
              </button>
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
                {settings.boardMode === 'no-guess' ? '无猜' : '经典随机'}
              </button>
            </div>
            <p className="text-[11px] mt-0.5 hidden sm:block" style={{ color: 'var(--text-muted)' }}>
              {isKidsMode
                ? '九宫格聚焦 · 猫头鹰互动推理训练'
                : '纯净经典手感 · 独立速通挑战'}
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
          {isKidsMode && (
            <button
              type="button"
              onClick={onOpenDojo}
              className="ceramic-btn h-9 px-2.5 sm:px-3 rounded-xl flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
              style={{
                color: activePuzzleId ? 'var(--accent-safe)' : 'var(--accent-teal)',
                borderColor: activePuzzleId ? 'var(--accent-safe)' : undefined,
              }}
              title="推理道馆：30 秒专练核心逻辑招式"
            >
              <GraduationCap className="w-4 h-4" />
              <span>道馆</span>
              {dojoDoneCount > 0 && (
                <span className="hidden md:inline text-[10px] font-bold tabular-nums opacity-80">
                  {dojoDoneCount}/{REASONING_PUZZLES.length}
                </span>
              )}
            </button>
          )}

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
            className="ceramic-btn h-9 px-2.5 rounded-xl flex items-center justify-center gap-1 cursor-pointer"
            style={{ color: unlockedBadgeCount > 0 ? 'var(--accent-amber)' : 'var(--text-secondary)' }}
            title="陶瓷勋章墙与成长统计"
            aria-label="陶瓷勋章墙与成长统计"
          >
            <Award className="w-4 h-4" />
            {unlockedBadgeCount > 0 && (
              <span className="text-[11px] font-extrabold tabular-nums">{unlockedBadgeCount}</span>
            )}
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
      <div className="ceramic-card rounded-2xl px-2.5 sm:px-4 py-2 flex items-center justify-between gap-2 sm:gap-3">
        {/* Prominent Remaining Mines Counter Badge */}
        {(() => {
          const isAllFlagged = remainingMines === 0 && board.totalMines > 0;
          const isOverFlagged = remainingMines < 0;
          const progressPct =
            board.totalMines > 0
              ? Math.min(100, Math.max(0, (board.flaggedCount / board.totalMines) * 100))
              : 0;

          const accentColor = isAllFlagged
            ? 'var(--accent-safe)'
            : 'var(--accent-mine)';
          const badgeBg = isAllFlagged
            ? 'var(--accent-safe-soft)'
            : 'var(--accent-mine-soft)';

          return (
            <div
              aria-live="polite"
              aria-label={`剩余雷数 ${remainingMines} 颗，共 ${board.totalMines} 颗`}
              className="flex items-center gap-2.5 px-2.5 sm:px-3.5 py-1.5 rounded-xl transition-colors"
              style={{
                backgroundColor: badgeBg,
                border: `1.5px solid ${isOverFlagged ? 'var(--accent-mine)' : 'transparent'}`,
              }}
            >
              <div
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center shrink-0 shadow-xs"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <CeramicMineIcon className="w-6 h-6 sm:w-7 sm:h-7" />
              </div>

              <div className="flex flex-col min-w-[78px] sm:min-w-[104px]">
                <div className="flex items-baseline gap-1.5 leading-none">
                  <span
                    className="text-[11px] font-bold tracking-tight"
                    style={{ color: accentColor }}
                  >
                    {isOverFlagged ? '红旗插多啦' : '剩余雷数'}
                  </span>
                  <span
                    className="hidden sm:inline text-[10px] font-semibold tabular-nums"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    / {board.totalMines}
                  </span>
                </div>

                <div className="flex items-baseline gap-1.5 mt-0.5">
                  <span
                    key={remainingMines}
                    className="counter-pop inline-block text-2xl sm:text-[28px] font-black tabular-nums leading-none"
                    style={{ color: accentColor }}
                  >
                    {remainingMines}
                  </span>
                  {isAllFlagged ? (
                    <span
                      className="text-[11px] font-bold leading-none"
                      style={{ color: 'var(--accent-safe)' }}
                    >
                      已标齐 ✓
                    </span>
                  ) : isOverFlagged ? (
                    <span
                      className="text-[11px] font-bold leading-none"
                      style={{ color: 'var(--accent-mine)' }}
                    >
                      多 {Math.abs(remainingMines)} 旗
                    </span>
                  ) : (
                    <span
                      className="text-[11px] font-semibold leading-none"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      颗
                    </span>
                  )}
                </div>

                {/* Subtle progress bar showing flagged ratio */}
                <div
                  className="w-full h-1 rounded-full overflow-hidden mt-1.5"
                  style={{ backgroundColor: 'var(--bg-surface)' }}
                  aria-hidden="true"
                >
                  <div
                    className="h-full rounded-full transition-all duration-200"
                    style={{
                      width: `${progressPct}%`,
                      backgroundColor: accentColor,
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })()}

        {/* Center Status / Restart */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              activePuzzleId === RANDOM_ENDGAME_ID
                ? startRandomEndgame()
                : activePuzzleId
                  ? startPuzzle(activePuzzleId)
                  : newGame()
            }
            className="ceramic-btn px-3 sm:px-4 h-10 rounded-xl flex items-center gap-1.5 text-xs sm:text-sm font-semibold cursor-pointer"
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
              className="hidden md:inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold"
              style={{
                backgroundColor: 'var(--accent-amber-soft)',
                color: 'var(--accent-amber)',
              }}
            >
              辅导练习中
            </span>
          )}
        </div>

        {/* Balanced Timer Capsule */}
        <div
          className="flex items-center gap-2 px-2.5 sm:px-3.5 py-1.5 rounded-xl"
          style={{
            backgroundColor: 'var(--bg-tray)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <Clock
            className="w-4 h-4 hidden sm:block shrink-0"
            style={{ color: 'var(--text-muted)' }}
          />
          <div className="flex flex-col items-end">
            <span className="text-[10px] font-semibold leading-none" style={{ color: 'var(--text-muted)' }}>
              思考用时
            </span>
            <span className="text-lg sm:text-xl font-extrabold tabular-nums leading-tight mt-0.5">
              {formatTimer(elapsedMs)}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
