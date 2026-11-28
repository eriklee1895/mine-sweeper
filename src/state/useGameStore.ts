import { create } from 'zustand';
import { soundEngine } from '../audio/soundEngine';
import { evaluateBadges, findNewlyUnlockedBadges, type EvaluatedBadge } from '../engine/badges';
import {
  chordCell,
  cloneBoard,
  createEmptyBoard,
  populateBoardWithMines,
  revealAllMinesOnLoss,
  revealCell,
  toggleMark,
} from '../engine/board';
import { compute3BVPerSecond, computeIOE } from '../engine/metrics';
import { clampCustomConfig, DIFFICULTY_ORDER, resolveDifficultyConfig } from '../engine/presets';
import {
  createPuzzleBoard,
  generateRandomEndgameBoard,
  RANDOM_ENDGAME_ID,
  REASONING_PUZZLES,
} from '../engine/puzzles';
import { findReasoningStep } from '../engine/solver';
import type {
  ActiveHint,
  BoardState,
  CoachTechniqueCounts,
  CustomDifficultyValues,
  DifficultyId,
  DifficultyStats,
  PersistedSettings,
  TouchActionMode,
} from '../engine/types';
import {
  createEmptyCoachTechniques,
  createEmptyDifficultyStats,
  loadPersistedData,
  savePersistedData,
} from '../storage/persistence';
import { generatorClient } from '../workers/generatorClient';

export interface LastGameSummary {
  threeBV: number;
  threeBVs: number;
  ioe: number;
  elapsedMs: number;
  isNewPB: boolean;
  independent: boolean;
  usedHint: boolean;
  usedUndo: boolean;
  newlyUnlockedBadges: EvaluatedBadge[];
}

export interface CoachCelebration {
  title: string;
  subtitle: string;
}

const SPOTLIGHT_PRAISES: CoachCelebration[] = [
  {
    title: '🌟 侦探直觉满分！',
    subtitle: '只用探照灯指了一下起点，剩下的逻辑全是你自己推出来的！',
  },
  {
    title: '🔎 哇，一点就通！',
    subtitle: '连思路提示都没看就破案啦，小侦探越来越敏锐咯！',
  },
  {
    title: '✨ 自己破案成功！',
    subtitle: '探照灯刚照过去，你一眼就看穿了这一步的秘密！',
  },
];

const CLUE_PRAISES: CoachCelebration[] = [
  {
    title: '🎉 漂亮！顺着线索想通啦！',
    subtitle: '没看最终结论就自己找对了这一步，逻辑力 +1！',
  },
  {
    title: '🦉 小猫头鹰为你鼓掌！',
    subtitle: '跟着线索一步步推出来，比直接看答案厉害多啦！',
  },
];

let praiseCounter = 0;

function pickPraise(stage: 'spotlight' | 'clue'): CoachCelebration {
  const list = stage === 'spotlight' ? SPOTLIGHT_PRAISES : CLUE_PRAISES;
  return list[praiseCounter++ % list.length];
}

interface GameStoreState {
  settings: PersistedSettings;
  stats: Record<DifficultyId, DifficultyStats>;
  coachTechniques: CoachTechniqueCounts;
  completedPuzzles: string[];
  unlockedBadges: string[];
  activePuzzleId: string | null;
  randomEndgameBadge: string | null;
  board: BoardState;
  touchMode: TouchActionMode;
  draftMarks: Record<number, 'mine' | 'safe'>;
  elapsedMs: number;
  effectiveClicks: number;
  usedHint: boolean;
  usedUndo: boolean;
  preMineSnapshot: BoardState | null;
  mineFullRevealed: boolean;
  roundRecorded: boolean;
  activeHint: ActiveHint | null;
  coachCelebration: CoachCelebration | null;
  hintFeedbackMessage: string | null;
  noticeToast: string | null;
  generationSlow: boolean;
  lastGameSummary: LastGameSummary | null;

  newGame: (overrideDifficultyId?: DifficultyId) => void;
  startPuzzle: (puzzleId: string) => void;
  startRandomEndgame: () => void;
  exitPuzzle: () => void;
  setDifficulty: (difficultyId: DifficultyId) => void;
  setCustomConfig: (config: CustomDifficultyValues) => void;
  handleReveal: (index: number) => Promise<void>;
  handleToggleMark: (index: number) => void;
  handleToggleDraft: (index: number) => void;
  clearDraftMarks: () => void;
  handleChord: (index: number) => void;
  undoMineHit: (triggerHintAfter?: boolean) => void;
  revealAllOnLoss: () => void;
  requestHint: (preferredAnchor?: number | null, forceRestart?: boolean) => void;
  jumpToHintReveal: () => void;
  clearHint: () => void;
  dismissCoachCelebration: () => void;
  setTouchMode: (mode: TouchActionMode) => void;
  updateSettings: (partial: Partial<PersistedSettings>) => void;
  resetStats: () => void;
  dismissNotice: () => void;
}

const initialPersisted = loadPersistedData();
soundEngine.setEnabled(initialPersisted.settings.soundEnabled);

const initialConfig = resolveDifficultyConfig(
  initialPersisted.settings.difficultyId,
  initialPersisted.settings.customConfig,
);

let generationRequestCounter = 0;
let timerIntervalId: ReturnType<typeof setInterval> | null = null;
let timerAnchorMs = 0;
let timerAccumulatedMs = 0;

function stopTimer() {
  if (timerIntervalId !== null) {
    clearInterval(timerIntervalId);
    timerIntervalId = null;
  }
}

function getCurrentElapsedMs(): number {
  if (timerIntervalId === null) {
    return timerAccumulatedMs;
  }
  return timerAccumulatedMs + Math.max(0, performance.now() - timerAnchorMs);
}

function persistSnapshot(
  state: Pick<
    GameStoreState,
    'settings' | 'stats' | 'coachTechniques' | 'completedPuzzles' | 'unlockedBadges'
  >,
) {
  savePersistedData({
    version: 1,
    settings: state.settings,
    stats: state.stats,
    coachTechniques: state.coachTechniques,
    completedPuzzles: state.completedPuzzles,
    unlockedBadges: state.unlockedBadges,
  });
}

export const useGameStore = create<GameStoreState>((set, get) => {
  const startTimer = () => {
    stopTimer();
    timerAnchorMs = performance.now();
    timerIntervalId = setInterval(() => {
      set({ elapsedMs: Math.floor(getCurrentElapsedMs()) });
    }, 100);
  };

  const pauseTimer = () => {
    timerAccumulatedMs = Math.floor(getCurrentElapsedMs());
    stopTimer();
    set({ elapsedMs: timerAccumulatedMs });
  };

  const resetTimer = () => {
    stopTimer();
    timerAccumulatedMs = 0;
    timerAnchorMs = 0;
    set({ elapsedMs: 0 });
  };

  const recordLossIfUnrecorded = () => {
    const state = get();
    if (state.activePuzzleId !== null) return;
    if (state.roundRecorded || state.board.status !== 'lost') return;
    const diffId = state.settings.difficultyId;
    const cur = state.stats[diffId];
    const nextStats: Record<DifficultyId, DifficultyStats> = {
      ...state.stats,
      [diffId]: {
        ...cur,
        gamesPlayed: cur.gamesPlayed + 1,
        currentStreak: 0,
      },
    };
    set({ stats: nextStats, roundRecorded: true });
    persistSnapshot({
      settings: state.settings,
      stats: nextStats,
      coachTechniques: state.coachTechniques,
      completedPuzzles: state.completedPuzzles,
      unlockedBadges: state.unlockedBadges,
    });
  };

  const recordWin = (board: BoardState, finalElapsedMs: number, clicks: number) => {
    const state = get();
    const assisted = state.usedHint || state.usedUndo;
    const independent = !assisted;

    if (state.activePuzzleId !== null) {
      const isCurated = state.activePuzzleId !== RANDOM_ENDGAME_ID;
      const alreadyDone = !isCurated || state.completedPuzzles.includes(state.activePuzzleId);
      const nextCompleted = alreadyDone
        ? state.completedPuzzles
        : [...state.completedPuzzles, state.activePuzzleId];

      const evaluated = evaluateBadges({
        stats: state.stats,
        coachTechniques: state.coachTechniques,
        completedPuzzles: nextCompleted,
      });
      const newlyUnlockedBadges = findNewlyUnlockedBadges(state.unlockedBadges, evaluated);
      const nextUnlockedBadges = Array.from(
        new Set([...state.unlockedBadges, ...newlyUnlockedBadges.map((b) => b.id)]),
      );

      const summary: LastGameSummary = {
        threeBV: board.threeBV,
        threeBVs: compute3BVPerSecond(board.threeBV, finalElapsedMs),
        ioe: computeIOE(board.threeBV, clicks),
        elapsedMs: finalElapsedMs,
        isNewPB: false,
        independent,
        usedHint: state.usedHint,
        usedUndo: state.usedUndo,
        newlyUnlockedBadges,
      };
      set({
        completedPuzzles: nextCompleted,
        unlockedBadges: nextUnlockedBadges,
        roundRecorded: true,
        lastGameSummary: summary,
      });
      if (!alreadyDone || newlyUnlockedBadges.length > 0) {
        persistSnapshot({
          settings: state.settings,
          stats: state.stats,
          coachTechniques: state.coachTechniques,
          completedPuzzles: nextCompleted,
          unlockedBadges: nextUnlockedBadges,
        });
      }
      return;
    }

    const diffId = state.settings.difficultyId;
    const cur = state.stats[diffId];
    const threeBVs = compute3BVPerSecond(board.threeBV, finalElapsedMs);
    const ioe = computeIOE(board.threeBV, clicks);

    const isNewPB =
      independent && (cur.bestTimeMs === null || finalElapsedMs < cur.bestTimeMs);
    const nextStreak = independent ? cur.currentStreak + 1 : cur.currentStreak;

    const nextStats: Record<DifficultyId, DifficultyStats> = {
      ...state.stats,
      [diffId]: {
        gamesPlayed: cur.gamesPlayed + 1,
        totalWins: cur.totalWins + 1,
        independentWins: cur.independentWins + (independent ? 1 : 0),
        currentStreak: nextStreak,
        bestStreak: Math.max(cur.bestStreak, nextStreak),
        bestTimeMs: isNewPB ? finalElapsedMs : cur.bestTimeMs,
        best3BVs:
          independent && (cur.best3BVs === null || threeBVs > cur.best3BVs)
            ? threeBVs
            : cur.best3BVs,
      },
    };

    const evaluated = evaluateBadges({
      stats: nextStats,
      coachTechniques: state.coachTechniques,
      completedPuzzles: state.completedPuzzles,
    });
    const newlyUnlockedBadges = findNewlyUnlockedBadges(state.unlockedBadges, evaluated);
    const nextUnlockedBadges = Array.from(
      new Set([...state.unlockedBadges, ...newlyUnlockedBadges.map((b) => b.id)]),
    );

    const summary: LastGameSummary = {
      threeBV: board.threeBV,
      threeBVs,
      ioe,
      elapsedMs: finalElapsedMs,
      isNewPB,
      independent,
      usedHint: state.usedHint,
      usedUndo: state.usedUndo,
      newlyUnlockedBadges,
    };

    set({
      stats: nextStats,
      unlockedBadges: nextUnlockedBadges,
      roundRecorded: true,
      lastGameSummary: summary,
    });

    persistSnapshot({
      settings: state.settings,
      stats: nextStats,
      coachTechniques: state.coachTechniques,
      completedPuzzles: state.completedPuzzles,
      unlockedBadges: nextUnlockedBadges,
    });
  };

  return {
    settings: initialPersisted.settings,
    stats: initialPersisted.stats,
    coachTechniques: initialPersisted.coachTechniques,
    completedPuzzles: initialPersisted.completedPuzzles,
    unlockedBadges: initialPersisted.unlockedBadges,
    activePuzzleId: null,
    randomEndgameBadge: null,
    board: createEmptyBoard(initialConfig.cols, initialConfig.rows, initialConfig.mines),
    touchMode: 'reveal',
    draftMarks: {},
    elapsedMs: 0,
    effectiveClicks: 0,
    usedHint: false,
    usedUndo: false,
    preMineSnapshot: null,
    mineFullRevealed: false,
    roundRecorded: false,
    activeHint: null,
    coachCelebration: null,
    hintFeedbackMessage: null,
    noticeToast: null,
    generationSlow: false,
    lastGameSummary: null,

    newGame: (overrideDifficultyId) => {
      const state = get();
      if (state.board.status === 'lost' && !state.roundRecorded) {
        recordLossIfUnrecorded();
      }
      generationRequestCounter++;
      resetTimer();

      const nextDifficultyId = overrideDifficultyId ?? state.settings.difficultyId;
      const nextSettings =
        nextDifficultyId !== state.settings.difficultyId
          ? { ...state.settings, difficultyId: nextDifficultyId }
          : state.settings;

      const cfg = resolveDifficultyConfig(nextDifficultyId, nextSettings.customConfig);

      set({
        settings: nextSettings,
        activePuzzleId: null,
        randomEndgameBadge: null,
        board: createEmptyBoard(cfg.cols, cfg.rows, cfg.mines),
        draftMarks: {},
        effectiveClicks: 0,
        usedHint: false,
        usedUndo: false,
        preMineSnapshot: null,
        mineFullRevealed: false,
        roundRecorded: false,
        activeHint: null,
        coachCelebration: null,
        hintFeedbackMessage: null,
        noticeToast: null,
        generationSlow: false,
        lastGameSummary: null,
      });

      if (nextSettings !== state.settings) {
        const latest = get();
        persistSnapshot({
          settings: latest.settings,
          stats: latest.stats,
          coachTechniques: latest.coachTechniques,
          completedPuzzles: latest.completedPuzzles,
          unlockedBadges: latest.unlockedBadges,
        });
      }
    },

    startPuzzle: (puzzleId) => {
      const puzzle = REASONING_PUZZLES.find((p) => p.id === puzzleId);
      if (!puzzle) return;

      generationRequestCounter++;
      resetTimer();
      const puzzleBoard = createPuzzleBoard(puzzle);

      set({
        activePuzzleId: puzzle.id,
        randomEndgameBadge: null,
        board: puzzleBoard,
        draftMarks: {},
        effectiveClicks: 0,
        usedHint: false,
        usedUndo: false,
        preMineSnapshot: null,
        mineFullRevealed: false,
        roundRecorded: false,
        activeHint: null,
        coachCelebration: null,
        hintFeedbackMessage: null,
        noticeToast: null,
        generationSlow: false,
        lastGameSummary: null,
      });
      startTimer();
    },

    startRandomEndgame: () => {
      generationRequestCounter++;
      resetTimer();
      const endgame = generateRandomEndgameBoard();

      set({
        activePuzzleId: RANDOM_ENDGAME_ID,
        randomEndgameBadge: endgame.skillBadge,
        board: endgame.board,
        draftMarks: {},
        effectiveClicks: 0,
        usedHint: false,
        usedUndo: false,
        preMineSnapshot: null,
        mineFullRevealed: false,
        roundRecorded: false,
        activeHint: null,
        coachCelebration: null,
        hintFeedbackMessage: null,
        noticeToast: null,
        generationSlow: false,
        lastGameSummary: null,
      });
      startTimer();
    },

    exitPuzzle: () => {
      get().newGame();
    },

    setDifficulty: (difficultyId) => {
      get().newGame(difficultyId);
    },

    setCustomConfig: (config) => {
      const clamped = clampCustomConfig(config);
      const state = get();
      const nextSettings: PersistedSettings = {
        ...state.settings,
        difficultyId: 'custom',
        customConfig: clamped,
      };
      set({ settings: nextSettings });
      persistSnapshot({
        settings: nextSettings,
        stats: state.stats,
        coachTechniques: state.coachTechniques,
        completedPuzzles: state.completedPuzzles,
        unlockedBadges: state.unlockedBadges,
      });
      get().newGame('custom');
    },

    handleReveal: async (index) => {
      const state = get();
      const { board, settings } = state;

      if (board.status === 'idle') {
        const requestId = ++generationRequestCounter;
        const slowTimer = setTimeout(() => {
          if (generationRequestCounter === requestId) {
            set({ generationSlow: true });
          }
        }, 80);

        set({
          board: { ...board, status: 'generating' },
          activeHint: null,
          hintFeedbackMessage: null,
        });

        const layout = await generatorClient.generate({
          cols: board.cols,
          rows: board.rows,
          totalMines: board.totalMines,
          firstClickIndex: index,
          mode: settings.boardMode,
          timeBudgetMs: 2500,
        });

        clearTimeout(slowTimer);

        if (generationRequestCounter !== requestId) {
          return;
        }

        const populated = populateBoardWithMines(
          board.cols,
          board.rows,
          layout.mineIndices,
          index,
          layout.degradedFromNoGuess,
        );
        const outcome = revealCell(populated, index);
        const clicks = 1;

        set({
          board: outcome.board,
          effectiveClicks: clicks,
          generationSlow: false,
          noticeToast: layout.degradedFromNoGuess
            ? '当前自定义雷密度较高，本次已降级为首击安全模式。'
            : null,
        });

        if (outcome.won) {
          soundEngine.playWin();
          recordWin(outcome.board, 100, clicks);
        } else {
          startTimer();
          if (outcome.revealedCountDelta > 3) {
            soundEngine.playCascade(outcome.revealedCountDelta);
          } else {
            soundEngine.playReveal();
          }
        }
        return;
      }

      if (board.status !== 'playing') return;

      const cell = board.cells[index];
      if (!cell || cell.revealed || cell.mark === 'flag') return;

      const snapshotBeforeMove = cell.isMine ? cloneBoard(board) : null;
      const outcome = revealCell(board, index);
      if (!outcome.changed) return;

      const nextClicks = state.effectiveClicks + 1;

      if (outcome.hitMine) {
        pauseTimer();
        soundEngine.playMine();

        const canUndo = settings.experienceMode === 'kids' && settings.allowUndoOnMine;
        if (!canUndo) {
          const exposed = revealAllMinesOnLoss(outcome.board);
          set({
            board: exposed,
            effectiveClicks: nextClicks,
            preMineSnapshot: null,
            mineFullRevealed: true,
            activeHint: null,
            coachCelebration: null,
            hintFeedbackMessage: null,
          });
          recordLossIfUnrecorded();
        } else {
          set({
            board: outcome.board,
            effectiveClicks: nextClicks,
            preMineSnapshot: snapshotBeforeMove,
            mineFullRevealed: false,
            activeHint: null,
            coachCelebration: null,
            hintFeedbackMessage: null,
          });
        }
        return;
      }

      if (outcome.won) {
        pauseTimer();
        const finalElapsed = Math.floor(getCurrentElapsedMs());
        soundEngine.playWin();
        set({
          board: outcome.board,
          draftMarks: {},
          effectiveClicks: nextClicks,
          activeHint: null,
          coachCelebration: null,
          hintFeedbackMessage: null,
        });
        recordWin(outcome.board, finalElapsed, nextClicks);
        return;
      }

      const selfSolvedStage =
        state.activeHint &&
        (state.activeHint.stage === 'spotlight' || state.activeHint.stage === 'clue') &&
        state.activeHint.step.action === 'reveal' &&
        state.activeHint.step.targetCells.includes(index)
          ? state.activeHint.stage
          : null;

      if (selfSolvedStage) {
        soundEngine.playAha();
      } else if (outcome.revealedCountDelta > 3) {
        soundEngine.playCascade(outcome.revealedCountDelta);
      } else {
        soundEngine.playReveal();
      }

      // Prune draft marks on any newly revealed cells
      const nextDrafts = { ...state.draftMarks };
      let draftChanged = false;
      for (const k of Object.keys(nextDrafts)) {
        const idx = Number(k);
        if (outcome.board.cells[idx]?.revealed) {
          delete nextDrafts[idx];
          draftChanged = true;
        }
      }

      set({
        board: outcome.board,
        ...(draftChanged ? { draftMarks: nextDrafts } : {}),
        effectiveClicks: nextClicks,
        activeHint: null,
        coachCelebration: selfSolvedStage ? pickPraise(selfSolvedStage) : null,
        hintFeedbackMessage: null,
      });
    },

    handleToggleMark: (index) => {
      const state = get();
      if (state.board.status !== 'playing') return;
      const outcome = toggleMark(state.board, index, state.settings.enableQuestionMark);
      if (!outcome.changed) return;

      const selfSolvedStage =
        state.activeHint &&
        (state.activeHint.stage === 'spotlight' || state.activeHint.stage === 'clue') &&
        state.activeHint.step.targetCells.includes(index) &&
        ((state.activeHint.step.action === 'flag' && outcome.newMark === 'flag') ||
          (state.activeHint.step.action === 'unflag' && outcome.newMark !== 'flag'))
          ? state.activeHint.stage
          : null;

      if (selfSolvedStage) {
        soundEngine.playAha();
      } else if (outcome.newMark === 'flag') {
        soundEngine.playFlag();
      } else {
        soundEngine.playUnflag();
      }

      const nextDrafts =
        index in state.draftMarks
          ? (() => {
              const copy = { ...state.draftMarks };
              delete copy[index];
              return copy;
            })()
          : state.draftMarks;

      set({
        board: outcome.board,
        draftMarks: nextDrafts,
        effectiveClicks: state.effectiveClicks + 1,
        activeHint: null,
        coachCelebration: selfSolvedStage ? pickPraise(selfSolvedStage) : null,
        hintFeedbackMessage: null,
      });
    },

    handleToggleDraft: (index) => {
      const state = get();
      if (state.settings.experienceMode !== 'kids' || state.board.status !== 'playing') return;
      const cell = state.board.cells[index];
      if (!cell || cell.revealed || cell.mark === 'flag') return;

      const current = state.draftMarks[index];
      const nextDrafts = { ...state.draftMarks };
      if (!current) {
        nextDrafts[index] = 'mine';
        soundEngine.playFlag();
      } else if (current === 'mine') {
        nextDrafts[index] = 'safe';
        soundEngine.playReveal();
      } else {
        delete nextDrafts[index];
        soundEngine.playUnflag();
      }

      set({ draftMarks: nextDrafts });
    },

    clearDraftMarks: () => {
      const state = get();
      if (Object.keys(state.draftMarks).length === 0) return;
      soundEngine.playUnflag();
      set({ draftMarks: {} });
    },

    handleChord: (index) => {
      const state = get();
      if (state.board.status !== 'playing') return;

      const snapshotBeforeChord = cloneBoard(state.board);
      const outcome = chordCell(state.board, index);
      if (!outcome.changed) return;

      const nextClicks = state.effectiveClicks + 1;

      if (outcome.hitMine) {
        pauseTimer();
        soundEngine.playMine();

        const canUndo =
          state.settings.experienceMode === 'kids' && state.settings.allowUndoOnMine;
        if (!canUndo) {
          const exposed = revealAllMinesOnLoss(outcome.board);
          set({
            board: exposed,
            effectiveClicks: nextClicks,
            preMineSnapshot: null,
            mineFullRevealed: true,
            activeHint: null,
            coachCelebration: null,
            hintFeedbackMessage: null,
          });
          recordLossIfUnrecorded();
        } else {
          set({
            board: outcome.board,
            effectiveClicks: nextClicks,
            preMineSnapshot: snapshotBeforeChord,
            mineFullRevealed: false,
            activeHint: null,
            coachCelebration: null,
            hintFeedbackMessage: null,
          });
        }
        return;
      }

      if (outcome.won) {
        pauseTimer();
        const finalElapsed = Math.floor(getCurrentElapsedMs());
        soundEngine.playWin();
        set({
          board: outcome.board,
          draftMarks: {},
          effectiveClicks: nextClicks,
          activeHint: null,
          coachCelebration: null,
          hintFeedbackMessage: null,
        });
        recordWin(outcome.board, finalElapsed, nextClicks);
        return;
      }

      const selfSolvedStage =
        state.activeHint &&
        (state.activeHint.stage === 'spotlight' || state.activeHint.stage === 'clue') &&
        state.activeHint.step.action === 'reveal' &&
        (state.activeHint.step.primaryClueCells.includes(index) ||
          state.activeHint.step.targetCells.some((t) => outcome.board.cells[t]?.revealed))
          ? state.activeHint.stage
          : null;

      if (selfSolvedStage) {
        soundEngine.playAha();
      } else if (outcome.revealedCountDelta > 2) {
        soundEngine.playCascade(outcome.revealedCountDelta);
      } else {
        soundEngine.playReveal();
      }

      const nextDrafts = { ...state.draftMarks };
      let draftChanged = false;
      for (const k of Object.keys(nextDrafts)) {
        const idx = Number(k);
        if (outcome.board.cells[idx]?.revealed) {
          delete nextDrafts[idx];
          draftChanged = true;
        }
      }

      set({
        board: outcome.board,
        ...(draftChanged ? { draftMarks: nextDrafts } : {}),
        effectiveClicks: nextClicks,
        activeHint: null,
        coachCelebration: selfSolvedStage ? pickPraise(selfSolvedStage) : null,
        hintFeedbackMessage: null,
      });
    },

    undoMineHit: (triggerHintAfter = false) => {
      const state = get();
      if (state.board.status !== 'lost' || !state.preMineSnapshot || state.mineFullRevealed) {
        return;
      }

      const explodedAnchor = state.board.explodedIndex;
      soundEngine.playUndo();
      set({
        board: state.preMineSnapshot,
        preMineSnapshot: null,
        usedUndo: true,
        activeHint: null,
        coachCelebration: null,
        hintFeedbackMessage: null,
      });
      startTimer();

      if (triggerHintAfter) {
        get().requestHint(explodedAnchor, true);
      }
    },

    revealAllOnLoss: () => {
      const state = get();
      if (state.board.status !== 'lost') return;
      const exposed = revealAllMinesOnLoss(state.board);
      set({
        board: exposed,
        preMineSnapshot: null,
        mineFullRevealed: true,
      });
      recordLossIfUnrecorded();
    },

    requestHint: (preferredAnchor = null, forceRestart = false) => {
      const state = get();
      if (state.settings.experienceMode !== 'kids') return;
      if (state.board.status !== 'playing') return;

      // Progressive 3-stage advancement: spotlight -> clue -> reveal
      if (state.activeHint && !forceRestart) {
        if (state.activeHint.stage === 'spotlight') {
          soundEngine.playHint();
          set({
            activeHint: {
              ...state.activeHint,
              stage: 'clue',
            },
          });
          return;
        }
        if (state.activeHint.stage === 'clue') {
          soundEngine.playHint();
          set({
            activeHint: {
              ...state.activeHint,
              stage: 'reveal',
            },
          });
          return;
        }
        return;
      }

      // Stage 1: Detective Spotlight — only point to which grid number(s) to start from
      const step = findReasoningStep(state.board, {
        checkWrongFlags: true,
        preferredAnchor,
      });
      if (!step) {
        set({
          hintFeedbackMessage:
            '当前盘面已没有纯逻辑必推格（经典随机模式有时会遇到二选一），切换到「无猜模式」可以全程靠推理哦。',
        });
        return;
      }

      soundEngine.playSpotlight();

      let nextCoachTechniques = state.coachTechniques;
      if (step.technique !== 'wrong-flag') {
        nextCoachTechniques = {
          ...state.coachTechniques,
          [step.technique]: state.coachTechniques[step.technique] + 1,
        };
      }

      set({
        activeHint: { stage: 'spotlight', step },
        coachCelebration: null,
        hintFeedbackMessage: null,
        usedHint: true,
        coachTechniques: nextCoachTechniques,
      });

      if (nextCoachTechniques !== state.coachTechniques) {
        const latest = get();
        persistSnapshot({
          settings: latest.settings,
          stats: latest.stats,
          coachTechniques: latest.coachTechniques,
          completedPuzzles: latest.completedPuzzles,
          unlockedBadges: latest.unlockedBadges,
        });
      }
    },

    jumpToHintReveal: () => {
      const state = get();
      if (!state.activeHint || state.activeHint.stage === 'reveal') return;
      soundEngine.playHint();
      set({
        activeHint: {
          ...state.activeHint,
          stage: 'reveal',
        },
      });
    },

    clearHint: () => {
      set({ activeHint: null, hintFeedbackMessage: null });
    },

    dismissCoachCelebration: () => {
      set({ coachCelebration: null });
    },

    setTouchMode: (mode) => {
      set({ touchMode: mode });
    },

    updateSettings: (partial) => {
      const state = get();
      const nextSettings: PersistedSettings = {
        ...state.settings,
        ...partial,
      };
      if (partial.soundEnabled !== undefined) {
        soundEngine.setEnabled(partial.soundEnabled);
      }

      const modeChanged =
        partial.boardMode !== undefined && partial.boardMode !== state.settings.boardMode;
      const switchingToStandard =
        partial.experienceMode === 'standard' && state.settings.experienceMode !== 'standard';

      set({
        settings: nextSettings,
        ...(switchingToStandard
          ? {
              activeHint: null,
              coachCelebration: null,
              hintFeedbackMessage: null,
              draftMarks: {},
              touchMode: state.touchMode === 'draft' ? 'reveal' : state.touchMode,
            }
          : {}),
      });
      persistSnapshot({
        settings: nextSettings,
        stats: state.stats,
        coachTechniques: state.coachTechniques,
        completedPuzzles: state.completedPuzzles,
        unlockedBadges: state.unlockedBadges,
      });

      if (switchingToStandard && state.activePuzzleId !== null) {
        get().newGame();
      } else if (modeChanged && state.board.status === 'idle') {
        get().newGame();
      }
    },

    resetStats: () => {
      const state = get();
      const freshStats = {} as Record<DifficultyId, DifficultyStats>;
      for (const id of DIFFICULTY_ORDER) {
        freshStats[id] = createEmptyDifficultyStats();
      }
      const freshCoach = createEmptyCoachTechniques();
      const recomputedUnlocked = evaluateBadges({
        stats: freshStats,
        coachTechniques: freshCoach,
        completedPuzzles: state.completedPuzzles,
      })
        .filter((b) => b.unlocked)
        .map((b) => b.id);

      set({
        stats: freshStats,
        coachTechniques: freshCoach,
        unlockedBadges: recomputedUnlocked,
      });
      persistSnapshot({
        settings: state.settings,
        stats: freshStats,
        coachTechniques: freshCoach,
        completedPuzzles: state.completedPuzzles,
        unlockedBadges: recomputedUnlocked,
      });
    },

    dismissNotice: () => {
      set({ noticeToast: null });
    },
  };
});
