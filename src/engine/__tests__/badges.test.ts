import { describe, expect, test } from 'bun:test';
import { createDefaultPersistedData } from '../../storage/persistence';
import { evaluateBadges, findNewlyUnlockedBadges } from '../badges';

describe('ceramic detective badge evaluator', () => {
  test('fresh player starts with 0 unlocked badges', () => {
    const fresh = createDefaultPersistedData();
    const badges = evaluateBadges({
      stats: fresh.stats,
      coachTechniques: fresh.coachTechniques,
      completedPuzzles: fresh.completedPuzzles,
    });
    expect(badges.length).toBe(6);
    expect(badges.every((b) => !b.unlocked)).toBe(true);
  });

  test('unlocks independent, first-win, challenger, and streak badges accurately', () => {
    const data = createDefaultPersistedData();
    data.stats.beginner.totalWins = 3;
    data.stats.beginner.independentWins = 3;
    data.stats.beginner.bestStreak = 3;

    const badges = evaluateBadges({
      stats: data.stats,
      coachTechniques: data.coachTechniques,
      completedPuzzles: ['dojo-04-classic-1-2'],
    });

    const unlockedIds = badges.filter((b) => b.unlocked).map((b) => b.id);
    expect(unlockedIds).toContain('first-win');
    expect(unlockedIds).toContain('independent-star');
    expect(unlockedIds).toContain('subtraction-master');
    expect(unlockedIds).toContain('streak-detective');
    expect(unlockedIds).toContain('board-challenger');
    expect(unlockedIds).not.toContain('dojo-master');

    const newly = findNewlyUnlockedBadges(['first-win'], badges);
    expect(newly.map((b) => b.id)).not.toContain('first-win');
    expect(newly.map((b) => b.id)).toContain('independent-star');
  });
});
