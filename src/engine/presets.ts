import type { CustomDifficultyValues, DifficultyConfig, DifficultyId } from './types';

export const DIFFICULTY_PRESETS: Record<Exclude<DifficultyId, 'custom'>, DifficultyConfig> = {
  starter: {
    id: 'starter',
    label: '启蒙',
    cols: 6,
    rows: 6,
    mines: 5,
    description: '大格护眼，适合初次认识推理规则',
  },
  beginner: {
    id: 'beginner',
    label: '初级',
    cols: 9,
    rows: 9,
    mines: 10,
    description: '经典入门盘，练习数满必雷与标满安全',
  },
  intermediate: {
    id: 'intermediate',
    label: '中级',
    cols: 16,
    rows: 16,
    mines: 40,
    description: '进阶思维训练，常出现 1-2 对比减法',
  },
  expert: {
    id: 'expert',
    label: '高级',
    cols: 30,
    rows: 16,
    mines: 99,
    description: '经典专家挑战，综合考验联合逻辑',
  },
};

export const DIFFICULTY_ORDER: DifficultyId[] = [
  'starter',
  'beginner',
  'intermediate',
  'expert',
  'custom',
];

export const CUSTOM_LIMITS = {
  minCols: 6,
  maxCols: 40,
  minRows: 6,
  maxRows: 30,
  maxDensity: 0.35,
} as const;

export function getMaxMinesForSize(cols: number, rows: number): number {
  const total = cols * rows;
  return Math.max(1, Math.min(total - 9, Math.floor(total * CUSTOM_LIMITS.maxDensity)));
}

export function clampCustomConfig(input: CustomDifficultyValues): CustomDifficultyValues {
  const cols = Math.min(
    CUSTOM_LIMITS.maxCols,
    Math.max(CUSTOM_LIMITS.minCols, Math.round(input.cols || CUSTOM_LIMITS.minCols)),
  );
  const rows = Math.min(
    CUSTOM_LIMITS.maxRows,
    Math.max(CUSTOM_LIMITS.minRows, Math.round(input.rows || CUSTOM_LIMITS.minRows)),
  );
  const maxMines = getMaxMinesForSize(cols, rows);
  const mines = Math.min(maxMines, Math.max(1, Math.round(input.mines || 1)));
  return { cols, rows, mines };
}

export function resolveDifficultyConfig(
  difficultyId: DifficultyId,
  customConfig: CustomDifficultyValues,
): DifficultyConfig {
  if (difficultyId === 'custom') {
    const safe = clampCustomConfig(customConfig);
    return {
      id: 'custom',
      label: '自定义',
      cols: safe.cols,
      rows: safe.rows,
      mines: safe.mines,
      description: `${safe.cols}×${safe.rows} · ${safe.mines} 颗雷`,
    };
  }
  return DIFFICULTY_PRESETS[difficultyId];
}
