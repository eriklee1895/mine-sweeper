import { DIFFICULTY_ORDER } from './presets';
import { REASONING_PUZZLES } from './puzzles';
import type { CoachTechniqueCounts, DifficultyId, DifficultyStats } from './types';

export type BadgeId =
  | 'first-win'
  | 'independent-star'
  | 'subtraction-master'
  | 'dojo-master'
  | 'streak-detective'
  | 'board-challenger';

export interface BadgeDefinition {
  id: BadgeId;
  title: string;
  subtitle: string;
  imageFile: string;
  unlockRule: string;
}

export interface EvaluatedBadge extends BadgeDefinition {
  unlocked: boolean;
  progressText: string;
  progressRatio: number; // 0..1
}

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'first-win',
    title: '初出茅庐',
    subtitle: '推理启蒙第一步',
    imageFile: 'badges/badge-first-win.png',
    unlockRule: '通关任意 1 局扫雷或 1 道道馆残局',
  },
  {
    id: 'independent-star',
    title: '火眼金睛',
    subtitle: '独立推理之星',
    imageFile: 'badges/badge-independent.png',
    unlockRule: '完成 1 局零提示零撤回的独立推理通关（用铅笔草稿也算！）',
  },
  {
    id: 'subtraction-master',
    title: '减法小达人',
    subtitle: '1-2 对比大师',
    imageFile: 'badges/badge-subtraction.png',
    unlockRule: '通关道馆进阶段任意 1 关，或在教练中练成 3 次对比减法',
  },
  {
    id: 'dojo-master',
    title: '道馆小宗师',
    subtitle: '残局破阵高手',
    imageFile: 'badges/badge-dojo-master.png',
    unlockRule: '通关推理道馆至少 5 道精选残局',
  },
  {
    id: 'streak-detective',
    title: '稳如泰山',
    subtitle: '连胜小侦探',
    imageFile: 'badges/badge-streak.png',
    unlockRule: '任意难度达成独立推理 3 连胜',
  },
  {
    id: 'board-challenger',
    title: '大盘勇者',
    subtitle: '挑战更大棋盘',
    imageFile: 'badges/badge-challenger.png',
    unlockRule: '独立推通初级（9×9）、中级或高级棋盘至少 1 局',
  },
];

export interface BadgeEvaluationInput {
  stats: Record<DifficultyId, DifficultyStats>;
  coachTechniques: CoachTechniqueCounts;
  completedPuzzles: string[];
}

export function evaluateBadges(input: BadgeEvaluationInput): EvaluatedBadge[] {
  const { stats, coachTechniques, completedPuzzles } = input;

  let totalWins = 0;
  let independentWins = 0;
  let bestStreak = 0;
  for (const id of DIFFICULTY_ORDER) {
    totalWins += stats[id].totalWins;
    independentWins += stats[id].independentWins;
    if (stats[id].bestStreak > bestStreak) bestStreak = stats[id].bestStreak;
  }

  const curatedDoneCount = REASONING_PUZZLES.filter((p) => completedPuzzles.includes(p.id)).length;

  const intermediateDojoIds = REASONING_PUZZLES.filter((p) => p.belt === 'intermediate').map(
    (p) => p.id,
  );
  const intermediateDojoDone = intermediateDojoIds.some((id) => completedPuzzles.includes(id));
  const subsetCoachCount = coachTechniques['subset-diff'] ?? 0;

  const biggerBoardIndependentWins =
    stats.beginner.independentWins +
    stats.intermediate.independentWins +
    stats.expert.independentWins;

  return BADGE_DEFINITIONS.map((def) => {
    switch (def.id) {
      case 'first-win': {
        const unlocked = totalWins >= 1 || curatedDoneCount >= 1;
        return {
          ...def,
          unlocked,
          progressRatio: unlocked ? 1 : 0,
          progressText: unlocked ? '已点亮 ✓' : '0 / 1 局',
        };
      }
      case 'independent-star': {
        const unlocked = independentWins >= 1;
        return {
          ...def,
          unlocked,
          progressRatio: unlocked ? 1 : 0,
          progressText: unlocked ? `已独立通关 ${independentWins} 局` : '0 / 1 局',
        };
      }
      case 'subtraction-master': {
        const unlocked = intermediateDojoDone || subsetCoachCount >= 3;
        return {
          ...def,
          unlocked,
          progressRatio: unlocked ? 1 : Math.min(1, subsetCoachCount / 3),
          progressText: unlocked ? '已掌握对比减法 ✓' : `对比减法练习 ${subsetCoachCount} / 3`,
        };
      }
      case 'dojo-master': {
        const target = 5;
        const unlocked = curatedDoneCount >= target;
        return {
          ...def,
          unlocked,
          progressRatio: Math.min(1, curatedDoneCount / target),
          progressText:
            curatedDoneCount >= REASONING_PUZZLES.length
              ? `全 ${REASONING_PUZZLES.length} 关大满贯！`
              : `${curatedDoneCount} / ${target} 关`,
        };
      }
      case 'streak-detective': {
        const target = 3;
        const unlocked = bestStreak >= target;
        return {
          ...def,
          unlocked,
          progressRatio: Math.min(1, bestStreak / target),
          progressText: unlocked ? `最高 ${bestStreak} 连胜` : `${bestStreak} / ${target} 连胜`,
        };
      }
      case 'board-challenger': {
        const unlocked = biggerBoardIndependentWins >= 1;
        return {
          ...def,
          unlocked,
          progressRatio: unlocked ? 1 : 0,
          progressText: unlocked ? `已破大盘 ${biggerBoardIndependentWins} 局` : '0 / 1 局',
        };
      }
      default: {
        const exhaustive: never = def.id;
        throw new Error(`Unhandled badge id: ${exhaustive}`);
      }
    }
  });
}

export function findNewlyUnlockedBadges(
  previousUnlockedIds: string[],
  evaluated: EvaluatedBadge[],
): EvaluatedBadge[] {
  const prev = new Set(previousUnlockedIds);
  return evaluated.filter((b) => b.unlocked && !prev.has(b.id));
}
