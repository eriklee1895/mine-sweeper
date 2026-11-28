export type DifficultyId = 'starter' | 'beginner' | 'intermediate' | 'expert' | 'custom';

export type BoardMode = 'no-guess' | 'classic';

export type ExperienceMode = 'kids' | 'standard';

export type ThemeMode = 'light' | 'dark';

export type TouchActionMode = 'reveal' | 'flag' | 'draft';

export type DraftMark = 'none' | 'mine' | 'safe';

export interface DraftConflict {
  clueIndex: number;
  clueNumber: number;
  kind: 'too-many' | 'too-few';
  assumedMines: number;
  maxPossibleMines: number;
}

export type GameStatus = 'idle' | 'generating' | 'playing' | 'won' | 'lost';

export type CellMark = 'none' | 'flag' | 'question';

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  cols: number;
  rows: number;
  mines: number;
  description: string;
}

export interface CustomDifficultyValues {
  cols: number;
  rows: number;
  mines: number;
}

export interface CellState {
  index: number;
  row: number;
  col: number;
  isMine: boolean;
  adjacentMines: number;
  revealed: boolean;
  mark: CellMark;
  exploded: boolean;
  wave: number;
}

export interface BoardState {
  cols: number;
  rows: number;
  totalMines: number;
  cells: CellState[];
  revealedCount: number;
  flaggedCount: number;
  safeCellsTotal: number;
  status: GameStatus;
  firstClickIndex: number | null;
  explodedIndex: number | null;
  lastActionIndex: number | null;
  degradedFromNoGuess: boolean;
  threeBV: number;
}

export type ReasoningLevel = 'L0' | 'L1' | 'L2' | 'L3';

export type ReasoningTechnique =
  | 'wrong-flag'
  | 'all-safe'
  | 'all-mines'
  | 'subset-diff'
  | 'coupled-constraints'
  | 'global-count';

export interface MathFormulaHint {
  leftLabel: string;
  leftTone: 'amber' | 'teal';
  operator: '−' | '=';
  rightLabel: string;
  rightTone: 'amber' | 'teal' | 'muted';
  resultLabel: string;
  resultTone: 'safe' | 'mine';
}

export interface ReasoningQuizOption {
  id: 'reveal' | 'flag' | 'unflag';
  label: string;
}

export interface ReasoningQuiz {
  question: string;
  options: [ReasoningQuizOption, ReasoningQuizOption];
  correctId: 'reveal' | 'flag' | 'unflag';
  correctFeedback: string;
  wrongFeedback: string;
}

export interface ReasoningStep {
  level: ReasoningLevel;
  technique: ReasoningTechnique;
  techniqueLabel: string;
  action: 'reveal' | 'flag' | 'unflag';
  primaryClueCells: number[];
  secondaryClueCells: number[];
  sharedCells: number[];
  focusCells: number[];
  targetCells: number[];
  /** Stage 1 spoiler-free playful badge (never reveals technique or answer) */
  spotlightBadge: string;
  /** Stage 1 spoiler-free nudge telling the child which grid number(s) to look at */
  spotlightPrompt: string;
  guideSteps: [string, string, string];
  revealExplanation: string;
  mathFormula?: MathFormulaHint;
  quiz?: ReasoningQuiz;
}

export type PuzzleBelt = 'starter' | 'intermediate' | 'master';

export interface PuzzleDefinition {
  id: string;
  order: number;
  belt: PuzzleBelt;
  title: string;
  skillBadge: string;
  level: ReasoningLevel;
  goalSummary: string;
  cols: number;
  rows: number;
  mines: number[];
  initialRevealed: number[];
  initialFlags?: number[];
}

export type HintStage = 'idle' | 'spotlight' | 'clue' | 'reveal';

export interface ActiveHint {
  stage: Exclude<HintStage, 'idle'>;
  step: ReasoningStep;
}

export interface DifficultyStats {
  gamesPlayed: number;
  totalWins: number;
  independentWins: number;
  currentStreak: number;
  bestStreak: number;
  bestTimeMs: number | null;
  best3BVs: number | null;
}

export type LearnableTechnique = Exclude<ReasoningTechnique, 'wrong-flag'>;

export type CoachTechniqueCounts = Record<LearnableTechnique, number>;

export interface PersistedSettings {
  theme: ThemeMode;
  experienceMode: ExperienceMode;
  boardMode: BoardMode;
  soundEnabled: boolean;
  allowUndoOnMine: boolean;
  enableQuestionMark: boolean;
  longPressMs: number;
  difficultyId: DifficultyId;
  customConfig: CustomDifficultyValues;
}

export interface PersistedData {
  version: 1;
  settings: PersistedSettings;
  stats: Record<DifficultyId, DifficultyStats>;
  coachTechniques: CoachTechniqueCounts;
  completedPuzzles: string[];
  unlockedBadges: string[];
}
