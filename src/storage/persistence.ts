import { clampCustomConfig, DIFFICULTY_ORDER } from '../engine/presets';
import type {
  CoachTechniqueCounts,
  DifficultyId,
  DifficultyStats,
  PersistedData,
  PersistedSettings,
} from '../engine/types';

const STORAGE_KEY = 'ceramic-sweeper:v1';

export function createEmptyDifficultyStats(): DifficultyStats {
  return {
    gamesPlayed: 0,
    totalWins: 0,
    independentWins: 0,
    currentStreak: 0,
    bestStreak: 0,
    bestTimeMs: null,
    best3BVs: null,
  };
}

export function createEmptyCoachTechniques(): CoachTechniqueCounts {
  return {
    'all-safe': 0,
    'all-mines': 0,
    'subset-diff': 0,
    'coupled-constraints': 0,
    'global-count': 0,
  };
}

export function createDefaultSettings(): PersistedSettings {
  return {
    theme: 'light',
    experienceMode: 'kids',
    boardMode: 'no-guess',
    soundEnabled: true,
    allowUndoOnMine: true,
    enableQuestionMark: false,
    longPressMs: 320,
    difficultyId: 'starter',
    customConfig: { cols: 12, rows: 10, mines: 18 },
  };
}

export function createDefaultPersistedData(): PersistedData {
  const stats = {} as Record<DifficultyId, DifficultyStats>;
  for (const id of DIFFICULTY_ORDER) {
    stats[id] = createEmptyDifficultyStats();
  }
  return {
    version: 1,
    settings: createDefaultSettings(),
    stats,
    coachTechniques: createEmptyCoachTechniques(),
    completedPuzzles: [],
    unlockedBadges: [],
  };
}

export function loadPersistedData(): PersistedData {
  const defaults = createDefaultPersistedData();
  if (typeof window === 'undefined' || !window.localStorage) {
    return defaults;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedData>;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) {
      return defaults;
    }

    const s = parsed.settings ?? ({} as Partial<PersistedSettings>);
    const settings: PersistedSettings = {
      theme: s.theme === 'dark' ? 'dark' : 'light',
      experienceMode: s.experienceMode === 'standard' ? 'standard' : 'kids',
      boardMode: s.boardMode === 'classic' ? 'classic' : 'no-guess',
      soundEnabled:
        typeof s.soundEnabled === 'boolean' ? s.soundEnabled : defaults.settings.soundEnabled,
      allowUndoOnMine:
        typeof s.allowUndoOnMine === 'boolean'
          ? s.allowUndoOnMine
          : defaults.settings.allowUndoOnMine,
      enableQuestionMark:
        typeof s.enableQuestionMark === 'boolean'
          ? s.enableQuestionMark
          : defaults.settings.enableQuestionMark,
      longPressMs:
        typeof s.longPressMs === 'number' && s.longPressMs >= 180 && s.longPressMs <= 700
          ? s.longPressMs
          : defaults.settings.longPressMs,
      difficultyId: DIFFICULTY_ORDER.includes(s.difficultyId as DifficultyId)
        ? (s.difficultyId as DifficultyId)
        : defaults.settings.difficultyId,
      customConfig: s.customConfig
        ? clampCustomConfig(s.customConfig)
        : defaults.settings.customConfig,
    };

    const stats = { ...defaults.stats };
    if (parsed.stats && typeof parsed.stats === 'object') {
      for (const id of DIFFICULTY_ORDER) {
        const entry = parsed.stats[id];
        if (entry && typeof entry === 'object') {
          stats[id] = {
            gamesPlayed: Number(entry.gamesPlayed) || 0,
            totalWins: Number(entry.totalWins) || 0,
            independentWins: Number(entry.independentWins) || 0,
            currentStreak: Number(entry.currentStreak) || 0,
            bestStreak: Number(entry.bestStreak) || 0,
            bestTimeMs: typeof entry.bestTimeMs === 'number' ? entry.bestTimeMs : null,
            best3BVs: typeof entry.best3BVs === 'number' ? entry.best3BVs : null,
          };
        }
      }
    }

    const ct = parsed.coachTechniques ?? ({} as Partial<CoachTechniqueCounts>);
    const coachTechniques: CoachTechniqueCounts = {
      'all-safe': Number(ct['all-safe']) || 0,
      'all-mines': Number(ct['all-mines']) || 0,
      'subset-diff': Number(ct['subset-diff']) || 0,
      'coupled-constraints': Number(ct['coupled-constraints']) || 0,
      'global-count': Number(ct['global-count']) || 0,
    };

    const completedPuzzles = Array.isArray(parsed.completedPuzzles)
      ? parsed.completedPuzzles.filter((id): id is string => typeof id === 'string')
      : [];
    const unlockedBadges = Array.isArray(parsed.unlockedBadges)
      ? parsed.unlockedBadges.filter((id): id is string => typeof id === 'string')
      : [];

    return {
      version: 1,
      settings,
      stats,
      coachTechniques,
      completedPuzzles,
      unlockedBadges,
    };
  } catch {
    return defaults;
  }
}

export function savePersistedData(data: PersistedData): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private browsing errors gracefully
  }
}
