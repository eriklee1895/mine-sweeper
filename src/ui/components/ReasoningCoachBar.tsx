import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Dices,
  Eye,
  GraduationCap,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import { DIFFICULTY_PRESETS } from '../../engine/presets';
import { RANDOM_ENDGAME_ID, REASONING_PUZZLES } from '../../engine/puzzles';
import type { DifficultyId, MathFormulaHint } from '../../engine/types';
import { useGameStore } from '../../state/useGameStore';
import { CeramicBadgeImage, CeramicMineIcon, CoachOwlAvatar } from './Icons';

interface ReasoningCoachBarProps {
  onOpenDojo?: () => void;
}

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

const FormulaPill: React.FC<{ formula: MathFormulaHint }> = ({ formula }) => {
  const toneStyle = (tone: 'amber' | 'teal' | 'muted' | 'safe' | 'mine'): React.CSSProperties => {
    if (tone === 'amber') {
      return { backgroundColor: 'var(--accent-amber-soft)', color: 'var(--accent-amber)' };
    }
    if (tone === 'teal') {
      return { backgroundColor: 'var(--accent-teal-soft)', color: 'var(--accent-teal)' };
    }
    if (tone === 'safe') {
      return { backgroundColor: 'var(--accent-safe-soft)', color: 'var(--accent-safe)' };
    }
    if (tone === 'mine') {
      return { backgroundColor: 'var(--accent-mine-soft)', color: 'var(--accent-mine)' };
    }
    return { backgroundColor: 'var(--bg-tray)', color: 'var(--text-secondary)' };
  };

  return (
    <div
      className="flex flex-wrap items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold"
      style={{ backgroundColor: 'var(--bg-canvas)', border: '1px solid var(--border-subtle)' }}
    >
      <span className="px-2 py-0.5 rounded-lg" style={toneStyle(formula.leftTone)}>
        {formula.leftLabel}
      </span>
      <span className="font-black text-sm" style={{ color: 'var(--text-muted)' }}>
        {formula.operator}
      </span>
      <span className="px-2 py-0.5 rounded-lg" style={toneStyle(formula.rightTone)}>
        {formula.rightLabel}
      </span>
      <span className="font-black text-sm" style={{ color: 'var(--text-muted)' }}>
        →
      </span>
      <span className="px-2 py-0.5 rounded-lg" style={toneStyle(formula.resultTone)}>
        {formula.resultLabel}
      </span>
    </div>
  );
};

export const ReasoningCoachBar: React.FC<ReasoningCoachBarProps> = ({ onOpenDojo }) => {
  const board = useGameStore((s) => s.board);
  const settings = useGameStore((s) => s.settings);
  const activePuzzleId = useGameStore((s) => s.activePuzzleId);
  const randomEndgameBadge = useGameStore((s) => s.randomEndgameBadge);
  const activeHint = useGameStore((s) => s.activeHint);
  const coachCelebration = useGameStore((s) => s.coachCelebration);
  const hintFeedbackMessage = useGameStore((s) => s.hintFeedbackMessage);
  const mineFullRevealed = useGameStore((s) => s.mineFullRevealed);
  const lastGameSummary = useGameStore((s) => s.lastGameSummary);
  const requestHint = useGameStore((s) => s.requestHint);
  const jumpToHintReveal = useGameStore((s) => s.jumpToHintReveal);
  const clearHint = useGameStore((s) => s.clearHint);
  const dismissCoachCelebration = useGameStore((s) => s.dismissCoachCelebration);
  const undoMineHit = useGameStore((s) => s.undoMineHit);
  const revealAllOnLoss = useGameStore((s) => s.revealAllOnLoss);
  const newGame = useGameStore((s) => s.newGame);
  const startPuzzle = useGameStore((s) => s.startPuzzle);
  const startRandomEndgame = useGameStore((s) => s.startRandomEndgame);
  const exitPuzzle = useGameStore((s) => s.exitPuzzle);
  const setDifficulty = useGameStore((s) => s.setDifficulty);
  const updateSettings = useGameStore((s) => s.updateSettings);

  const [quizState, setQuizState] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [showLossModal, setShowLossModal] = useState(false);
  const [lossModalDismissed, setLossModalDismissed] = useState(false);

  // Reset quiz feedback whenever a new hint step appears or clears
  const hintStepKey = activeHint?.step ?? null;
  useEffect(() => {
    if (hintStepKey === null || hintStepKey) {
      setQuizState('idle');
    }
  }, [hintStepKey]);

  // Brief delay on mine hit so the child sees the blast shockwave on the board first, then pop centered alert modal
  useEffect(() => {
    if (board.status !== 'lost' || board.explodedIndex === null) {
      setShowLossModal(false);
      setLossModalDismissed(false);
      return;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const delayMs = reducedMotion ? 0 : 360;
    const timer = setTimeout(() => {
      setShowLossModal(true);
    }, delayMs);

    return () => clearTimeout(timer);
  }, [board.status, board.explodedIndex]);

  // Allow Escape to dismiss the centered mine alert modal so the player can inspect the board
  useEffect(() => {
    if (!showLossModal || lossModalDismissed) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLossModalDismissed(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showLossModal, lossModalDismissed]);

  const isRandomEndgame = activePuzzleId === RANDOM_ENDGAME_ID;
  const activePuzzle =
    activePuzzleId && !isRandomEndgame
      ? (REASONING_PUZZLES.find((p) => p.id === activePuzzleId) ?? null)
      : null;
  const nextPuzzle = activePuzzle
    ? (REASONING_PUZZLES.find((p) => p.order === activePuzzle.order + 1) ?? null)
    : null;

  // 1. Victory Card
  if (board.status === 'won' && lastGameSummary) {
    const nextDiff = NEXT_DIFFICULTY[settings.difficultyId];
    return (
      <section aria-live="polite" className="w-full max-w-2xl mx-auto px-3 sm:px-6">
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
                  <h2 className="text-sm sm:text-base font-bold">
                    {isRandomEndgame
                      ? '随机 30 秒残局过关啦！'
                      : activePuzzle
                        ? `第 ${activePuzzle.order} 关「${activePuzzle.title}」过关啦！`
                        : '太棒了！全盘推理通关'}
                  </h2>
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
                  {isRandomEndgame ? (
                    <>
                      本局关键招式：<strong>{randomEndgameBadge ?? '纯逻辑收官'}</strong> · 用时{' '}
                      {formatElapsedReadable(lastGameSummary.elapsedMs)}
                    </>
                  ) : activePuzzle ? (
                    <>
                      掌握招式：<strong>{activePuzzle.skillBadge}</strong> · 用时{' '}
                      {formatElapsedReadable(lastGameSummary.elapsedMs)}
                    </>
                  ) : (
                    <>
                      用时 {formatElapsedReadable(lastGameSummary.elapsedMs)} · 3BV{' '}
                      <strong className="tabular-nums">{lastGameSummary.threeBV}</strong> · 速度{' '}
                      <strong className="tabular-nums">{lastGameSummary.threeBVs}</strong> 3BV/s
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isRandomEndgame ? (
                <>
                  <button
                    type="button"
                    onClick={() => exitPuzzle()}
                    className="ceramic-btn px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    回自由扫雷
                  </button>
                  <button
                    type="button"
                    onClick={() => startRandomEndgame()}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer text-white shadow-sm"
                    style={{ backgroundColor: 'var(--accent-safe)' }}
                  >
                    <Dices className="w-3.5 h-3.5" />
                    再来一道随机残局
                  </button>
                </>
              ) : activePuzzle ? (
                <>
                  <button
                    type="button"
                    onClick={() => exitPuzzle()}
                    className="ceramic-btn px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    回自由扫雷
                  </button>
                  {nextPuzzle ? (
                    <button
                      type="button"
                      onClick={() => startPuzzle(nextPuzzle.id)}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer text-white shadow-sm"
                      style={{ backgroundColor: 'var(--accent-safe)' }}
                    >
                      下一关：{nextPuzzle.title}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startRandomEndgame()}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer text-white shadow-sm"
                      style={{ backgroundColor: 'var(--accent-safe)' }}
                    >
                      <Dices className="w-3.5 h-3.5" />全 10 关毕业！抽一道随机残局
                    </button>
                  )}
                </>
              ) : (
                <>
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
                </>
              )}
            </div>
          </div>

          {/* Newly Unlocked Ceramic Badge Celebration Strip */}
          {lastGameSummary.newlyUnlockedBadges.length > 0 && (
            <div
              className="rounded-xl px-3.5 py-2.5 flex flex-wrap items-center gap-3"
              style={{
                backgroundColor: 'var(--accent-amber-soft)',
                border: '1px solid var(--accent-amber)',
              }}
            >
              <span
                className="text-xs font-extrabold flex items-center gap-1"
                style={{ color: 'var(--accent-amber)' }}
              >
                <Sparkles className="w-4 h-4" />
                点亮新陶瓷勋章！
              </span>
              <div className="flex flex-wrap items-center gap-2.5">
                {lastGameSummary.newlyUnlockedBadges.map((badge) => (
                  <div
                    key={badge.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl"
                    style={{ backgroundColor: 'var(--bg-surface)' }}
                  >
                    <CeramicBadgeImage
                      imageFile={badge.imageFile}
                      alt={badge.title}
                      unlocked={true}
                      className="w-7 h-7"
                    />
                    <span className="text-xs font-bold">{badge.title}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  // 2. Centered Mine Blast Alert Modal + Compact Fallback Bar when dismissed to inspect board
  if (board.status === 'lost') {
    const canUndo =
      !mineFullRevealed && settings.experienceMode === 'kids' && settings.allowUndoOnMine;
    const explodedCoord =
      board.explodedIndex !== null
        ? `第 ${Math.floor(board.explodedIndex / board.cols) + 1} 行第 ${(board.explodedIndex % board.cols) + 1} 列`
        : null;

    const handleRestartLost = () => {
      if (isRandomEndgame) {
        startRandomEndgame();
      } else if (activePuzzle) {
        startPuzzle(activePuzzle.id);
      } else {
        newGame();
      }
    };

    const handleRevealBoardAndClose = () => {
      revealAllOnLoss();
      setLossModalDismissed(true);
    };

    return (
      <>
        {/* Centered Mine Alert Modal (pops cleanly in viewport center so zero scrolling on small screens) */}
        {showLossModal && !lossModalDismissed && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <button
              type="button"
              aria-label="关闭弹窗查看棋盘"
              tabIndex={-1}
              onClick={() => setLossModalDismissed(true)}
              className="fixed inset-0 bg-black/35 backdrop-blur-[2px] cursor-default"
            />
            <div
              role="alertdialog"
              aria-modal="true"
              aria-label="踩到地雷提醒"
              className="relative z-10 ceramic-card mine-modal-pop w-full max-w-md rounded-3xl p-5 sm:p-6 flex flex-col items-center text-center gap-4"
              style={{
                borderColor: 'var(--accent-mine)',
                borderWidth: '1.5px',
              }}
            >
              <button
                type="button"
                onClick={() => setLossModalDismissed(true)}
                className="absolute top-3.5 right-3.5 w-8 h-8 rounded-xl flex items-center justify-center hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
                aria-label="关闭弹窗查看棋盘"
                title="先看看棋盘"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Unified Single Hero Visual: Comforting Owl with corner mine badge (Kids) or crisp Mine Emblem (Standard) */}
              <div className="pt-1 flex items-center justify-center">
                {settings.experienceMode === 'kids' ? (
                  <div className="relative flex items-center justify-center">
                    <div
                      className="w-24 h-24 rounded-full flex items-center justify-center"
                      style={{
                        backgroundColor: 'var(--accent-mine-soft)',
                        border: '1.5px solid var(--border-subtle)',
                      }}
                    >
                      <CoachOwlAvatar
                        mood="comfort"
                        alt="捧着暖光小灯泡鼓励你的小猫头鹰"
                        className="w-20 h-20"
                      />
                    </div>
                    <div
                      className="absolute -bottom-1 -right-1 w-10 h-10 rounded-full flex items-center justify-center shadow-md"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        border: '2px solid var(--accent-mine)',
                      }}
                    >
                      <span aria-hidden="true" className="mine-blast-ring" />
                      <CeramicMineIcon className="w-7 h-7 relative z-10" />
                    </div>
                  </div>
                ) : (
                  <div
                    className="relative w-20 h-20 rounded-full flex items-center justify-center shadow-sm"
                    style={{
                      backgroundColor: 'var(--accent-mine-soft)',
                      border: '2px solid var(--accent-mine)',
                    }}
                  >
                    <span aria-hidden="true" className="mine-blast-ring" />
                    <CeramicMineIcon className="w-12 h-12 relative z-10" />
                  </div>
                )}
              </div>

              {/* Headline & Coordinates */}
              <div className="flex flex-col items-center gap-1.5">
                <div className="flex items-center gap-2 flex-wrap justify-center">
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold"
                    style={{
                      backgroundColor: 'var(--accent-mine-soft)',
                      color: 'var(--accent-mine)',
                    }}
                  >
                    💥 触发小地雷
                  </span>
                  {explodedCoord && (
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                      style={{
                        backgroundColor: 'var(--bg-tray)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {explodedCoord}
                    </span>
                  )}
                </div>

                <h2 className="text-lg sm:text-xl font-extrabold mt-0.5">
                  {canUndo ? '哎呀，踩到一颗小地雷啦～' : '这一局踩到地雷啦'}
                </h2>
                <p
                  className="text-xs sm:text-[13px] leading-relaxed max-w-sm"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {canUndo
                    ? '没关系，逻辑就是从试错里练出来的！撤回这一步，小猫头鹰就近用探照灯带你看看这里怎么推！'
                    : '没关系，可以先看看全盘雷区复盘一下，下一局继续靠推理拿下！'}
                </p>
              </div>

              {/* Action Buttons (Large & Thumb-Friendly) */}
              <div className="w-full flex flex-col gap-2 pt-1">
                {canUndo ? (
                  <>
                    <button
                      type="button"
                      onClick={() => undoMineHit(true)}
                      className="w-full py-2.5 px-4 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer text-white shadow-sm"
                      style={{ backgroundColor: 'var(--accent-amber)' }}
                    >
                      <Lightbulb className="w-4 h-4" />
                      撤回并看怎么推
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => undoMineHit(false)}
                        className="ceramic-btn py-2.5 px-3 rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Undo2 className="w-4 h-4" />
                        撤回一步
                      </button>
                      <button
                        type="button"
                        onClick={handleRevealBoardAndClose}
                        className="ceramic-btn py-2.5 px-3 rounded-2xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        <Eye className="w-4 h-4" />
                        查看全盘雷区
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setLossModalDismissed(true)}
                      className="ceramic-btn py-2.5 px-3 rounded-2xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <Eye className="w-4 h-4" />
                      查看全盘雷区
                    </button>
                    <button
                      type="button"
                      onClick={handleRestartLost}
                      className="py-2.5 px-4 rounded-2xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 cursor-pointer text-white shadow-sm"
                      style={{ backgroundColor: 'var(--accent-amber)' }}
                    >
                      <RotateCcw className="w-4 h-4" />
                      {isRandomEndgame
                        ? '换一道随机残局'
                        : activePuzzle
                          ? '重玩这一关'
                          : '重新开始'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Compact Bottom Strip (only shown after dismissing modal to inspect board) */}
        {lossModalDismissed && (
          <section aria-live="polite" className="w-full max-w-2xl mx-auto px-3 sm:px-6">
            <div
              className="ceramic-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2.5"
              style={{ borderColor: 'var(--accent-mine)' }}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: 'var(--accent-mine)' }}
                />
                <span className="text-xs sm:text-sm font-bold">
                  {mineFullRevealed ? '全盘雷区已展开' : '已踩到地雷'}
                  {explodedCoord ? `（${explodedCoord}）` : ''}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {canUndo ? (
                  <>
                    <button
                      type="button"
                      onClick={() => undoMineHit(false)}
                      className="ceramic-btn px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      撤回一步
                    </button>
                    <button
                      type="button"
                      onClick={() => undoMineHit(true)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer text-white shadow-sm"
                      style={{ backgroundColor: 'var(--accent-amber)' }}
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      撤回并看怎么推
                    </button>
                    <button
                      type="button"
                      onClick={revealAllOnLoss}
                      className="px-2 py-1.5 rounded-xl text-xs font-medium cursor-pointer hover:underline"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      查看全盘
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleRestartLost}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer text-white shadow-sm"
                    style={{ backgroundColor: 'var(--accent-amber)' }}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {isRandomEndgame ? '换一道随机残局' : activePuzzle ? '重玩这一关' : '重新开始'}
                  </button>
                )}
              </div>
            </div>
          </section>
        )}
      </>
    );
  }

  // 3. Active 3-Stage Progressive Detective Coach Card (Spotlight -> Clue/Quiz -> Reveal)
  if (activeHint) {
    const { stage, step } = activeHint;
    const isSpotlight = stage === 'spotlight';
    const isReveal = stage === 'reveal';
    const hasSecondary = step.secondaryClueCells.length > 0;
    const stageOrder = isSpotlight ? 1 : stage === 'clue' ? 2 : 3;
    const owlMood = quizState === 'correct' ? 'win' : quizState === 'wrong' ? 'comfort' : 'think';

    const handleQuizAnswer = (optionId: 'reveal' | 'flag' | 'unflag') => {
      if (!step.quiz) return;
      if (optionId === step.quiz.correctId) {
        setQuizState('correct');
        soundEngine.playWin();
        jumpToHintReveal();
      } else {
        setQuizState('wrong');
        soundEngine.playUnflag();
      }
    };

    const stepperItems = [
      { n: 1, label: '探照灯指路' },
      { n: 2, label: '思路问答' },
      { n: 3, label: '揭晓结论' },
    ];

    return (
      <section aria-live="polite" className="w-full max-w-2xl mx-auto px-3 sm:px-6">
        <div
          className="ceramic-card rounded-2xl p-4 flex flex-col gap-3"
          style={{
            borderColor: isReveal
              ? step.action === 'reveal'
                ? 'var(--accent-safe)'
                : 'var(--accent-mine)'
              : isSpotlight
                ? 'var(--accent-teal)'
                : 'var(--accent-amber)',
          }}
        >
          {/* Header: Detective badge + 3-stage stepper + close */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold"
                style={{
                  backgroundColor: isSpotlight
                    ? 'var(--accent-teal-soft)'
                    : 'var(--accent-amber-soft)',
                  color: isSpotlight ? 'var(--accent-teal)' : 'var(--accent-amber)',
                }}
              >
                {isSpotlight ? (
                  <Compass className="w-3.5 h-3.5" />
                ) : (
                  <Lightbulb className="w-3.5 h-3.5" />
                )}
                {isSpotlight ? step.spotlightBadge : step.techniqueLabel}
              </span>

              {/* Compact 3-Step Detective Progress Stepper */}
              <div className="flex items-center gap-1 text-[11px] font-semibold">
                {stepperItems.map((item, i) => {
                  const isCurrent = stageOrder === item.n;
                  const isDone = stageOrder > item.n;
                  return (
                    <React.Fragment key={item.n}>
                      <span
                        className="px-2 py-0.5 rounded-full transition-colors"
                        style={{
                          backgroundColor: isCurrent
                            ? isReveal
                              ? 'var(--accent-safe-soft)'
                              : isSpotlight
                                ? 'var(--accent-teal-soft)'
                                : 'var(--accent-amber-soft)'
                            : isDone
                              ? 'var(--bg-tray)'
                              : 'transparent',
                          color: isCurrent
                            ? isReveal
                              ? 'var(--accent-safe)'
                              : isSpotlight
                                ? 'var(--accent-teal)'
                                : 'var(--accent-amber)'
                            : isDone
                              ? 'var(--text-secondary)'
                              : 'var(--text-muted)',
                          opacity: isCurrent || isDone ? 1 : 0.65,
                        }}
                      >
                        {isDone ? '✓' : `${item.n}.`} {item.label}
                      </span>
                      {i < stepperItems.length - 1 && (
                        <span style={{ color: 'var(--text-muted)', opacity: 0.5 }}>›</span>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              {/* Visual ring legend (shown in Stage 2/3, or A/B pair legend in Stage 1) */}
              <div
                className="hidden md:flex items-center gap-2.5 text-[11px] ml-1"
                style={{ color: 'var(--text-muted)' }}
              >
                {step.primaryClueCells.length > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <span
                      className="w-2.5 h-2.5 rounded-full border-2"
                      style={{ borderColor: 'var(--accent-amber)' }}
                    />
                    {hasSecondary ? '搭档 A' : isSpotlight ? '起手数字' : '主依据'}
                  </span>
                )}
                {hasSecondary && (
                  <span className="inline-flex items-center gap-1">
                    <span
                      className="w-2.5 h-2.5 rounded-full border-2"
                      style={{ borderColor: 'var(--accent-teal)' }}
                    />
                    {isSpotlight ? '搭档 B' : '对比依据'}
                  </span>
                )}
                {!isSpotlight && step.sharedCells.length > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <span
                      className="w-2.5 h-2.5 rounded border border-dashed"
                      style={{ borderColor: 'var(--accent-amber)' }}
                    />
                    公共区
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={clearHint}
              className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--bg-surface-hover)] cursor-pointer shrink-0"
              style={{ color: 'var(--text-muted)' }}
              aria-label="关闭推理提示"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body: Stage 1 Spotlight OR Stage 2 Clue + Quiz OR Stage 3 Conclusion */}
          <div className="flex items-start gap-3">
            <CoachOwlAvatar
              mood={owlMood}
              alt="举着放大镜思考的小猫头鹰教练"
              className="w-12 h-12 sm:w-16 sm:h-16 mt-0.5"
            />
            <div className="flex-1 min-w-0 flex flex-col gap-2.5">
              {/* Visual Grade-2/3 Math Equation Card */}
              {step.mathFormula && isReveal && <FormulaPill formula={step.mathFormula} />}

              {isSpotlight ? (
                <>
                  <p
                    className="text-xs sm:text-[13.5px] leading-relaxed font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {step.spotlightPrompt}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      ✨ 自己推出来直接点棋盘，猫头鹰会为你欢呼哦！
                    </span>
                    <div className="flex items-center gap-2 ml-auto">
                      <button
                        type="button"
                        onClick={() => requestHint()}
                        className="px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer text-white shadow-sm"
                        style={{ backgroundColor: 'var(--accent-amber)' }}
                      >
                        <Lightbulb className="w-3.5 h-3.5" />
                        还是没思路，教我怎么想
                      </button>
                      <button
                        type="button"
                        onClick={jumpToHintReveal}
                        className="text-[11px] font-semibold px-2 py-1 rounded-lg cursor-pointer hover:underline"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        直接看结论 →
                      </button>
                    </div>
                  </div>
                </>
              ) : !isReveal ? (
                <>
                  <ol className="flex flex-col gap-1.5 text-xs sm:text-[13px] leading-relaxed">
                    {step.guideSteps.map((line, idx) => (
                      <li key={line} className="flex items-start gap-2">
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

                  {/* Interactive 2-choice Quiz for 8-year-olds */}
                  {step.quiz ? (
                    <div
                      className="rounded-xl p-3 flex flex-col gap-2"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                        小猫头鹰考考你：{step.quiz.question}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {step.quiz.options.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleQuizAnswer(opt.id)}
                            className="ceramic-btn px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                          >
                            {opt.label}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={jumpToHintReveal}
                          className="ml-auto text-[11px] font-semibold px-2 py-1 rounded-lg cursor-pointer hover:underline"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          直接看结论 →
                        </button>
                      </div>
                      {quizState === 'wrong' && (
                        <p
                          className="text-xs leading-relaxed font-medium"
                          style={{ color: 'var(--accent-amber)' }}
                        >
                          {step.quiz.wrongFeedback}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        想出答案就可以直接动手点击棋盘，或者再看结论：
                      </span>
                      <button
                        type="button"
                        onClick={jumpToHintReveal}
                        className="px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer text-white shrink-0 shadow-sm"
                        style={{ backgroundColor: 'var(--accent-amber)' }}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        看推导结论
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex flex-col gap-2">
                  {quizState === 'correct' && step.quiz && (
                    <div
                      className="text-xs font-bold px-3 py-1.5 rounded-xl"
                      style={{
                        backgroundColor: 'var(--accent-safe-soft)',
                        color: 'var(--accent-safe)',
                      }}
                    >
                      🎉 {step.quiz.correctFeedback}
                    </div>
                  )}
                  <p className="text-xs sm:text-[13px] leading-relaxed font-medium">
                    {step.revealExplanation}
                  </p>
                  <div
                    className="flex items-center gap-1.5 text-xs font-semibold"
                    style={{
                      color: step.action === 'reveal' ? 'var(--accent-safe)' : 'var(--accent-mine)',
                    }}
                  >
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

  // 3.5. Playful "Aha! Solved it yourself!" Mini-Celebration Banner
  if (coachCelebration && board.status === 'playing') {
    return (
      <section aria-live="polite" className="w-full max-w-2xl mx-auto px-3 sm:px-6">
        <div
          className="ceramic-card coach-celebrate-pop rounded-2xl px-4 py-3 flex items-center justify-between gap-3"
          style={{
            borderColor: 'var(--accent-safe)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <CoachOwlAvatar
              mood="win"
              alt="为你鼓掌欢呼的小猫头鹰"
              className="w-12 h-12 sm:w-14 sm:h-14 shrink-0"
            />
            <div className="min-w-0">
              <div
                className="text-xs sm:text-sm font-extrabold"
                style={{ color: 'var(--accent-safe)' }}
              >
                {coachCelebration.title}
              </div>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                {coachCelebration.subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={dismissCoachCelebration}
            className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--bg-surface-hover)] cursor-pointer shrink-0"
            style={{ color: 'var(--text-muted)' }}
            aria-label="关闭表扬提示"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </section>
    );
  }

  // 4. Active Reasoning Dojo Puzzle Goal Strip (when playing a curated or random endgame with no hint open)
  if ((activePuzzle || isRandomEndgame) && board.status === 'playing') {
    return (
      <section className="w-full max-w-2xl mx-auto px-3 sm:px-6">
        <div
          className="ceramic-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2.5"
          style={{ borderColor: 'var(--accent-amber)' }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {isRandomEndgame ? (
              <Dices className="w-5 h-5 shrink-0" style={{ color: 'var(--accent-amber)' }} />
            ) : (
              <GraduationCap
                className="w-5 h-5 shrink-0"
                style={{ color: 'var(--accent-amber)' }}
              />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs sm:text-sm font-bold">
                  {activePuzzle
                    ? `道馆第 ${activePuzzle.order} 关 · ${activePuzzle.title}`
                    : '随机 30 秒残局挑战'}
                </span>
                <span
                  className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                  style={{
                    backgroundColor: 'var(--accent-amber-soft)',
                    color: 'var(--accent-amber)',
                  }}
                >
                  {activePuzzle ? activePuzzle.skillBadge : (randomEndgameBadge ?? '纯逻辑收官')}
                </span>
              </div>
              <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                {activePuzzle
                  ? activePuzzle.goalSummary
                  : '最后几步关键推理！100% 纯逻辑可解，卡壳随时点「探照灯提示」'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isRandomEndgame ? (
              <button
                type="button"
                onClick={() => startRandomEndgame()}
                className="ceramic-btn px-2.5 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer"
              >
                换一题
              </button>
            ) : (
              onOpenDojo && (
                <button
                  type="button"
                  onClick={onOpenDojo}
                  className="ceramic-btn px-2.5 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer"
                >
                  换一关
                </button>
              )
            )}
            <button
              type="button"
              onClick={() => exitPuzzle()}
              className="px-2.5 py-1.5 rounded-xl text-[11px] font-medium cursor-pointer hover:underline"
              style={{ color: 'var(--text-muted)' }}
            >
              退出道馆
            </button>
          </div>
        </div>
      </section>
    );
  }

  // 5. Fallback message when classic mode hits a pure guess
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
