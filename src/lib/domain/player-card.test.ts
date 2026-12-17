import { describe, expect, it } from 'vitest';
import { computeMemberAchievements, computePlayerCardRatings } from './player-card';
import type { MatchPlayerStatRow, MatchRow } from '@/types/database';

function makeCompletedMatch(
  id: string,
  played_at: string,
  score_a: number,
  score_b: number
): MatchRow {
  return {
    id,
    team_id: 't1',
    mode: 'racha',
    status: 'completed',
    played_at,
    location: 'Arena',
    team_a_name: 'Coletes',
    team_b_name: 'Sem Colete',
    score_a,
    score_b,
    voting_status: 'finished',
    created_by: 'u1',
    created_at: played_at,
  };
}

describe('player card ratings & achievements', () => {
  it('starts a brand new player with 0 matches at balanced base OVR 65 with only FIN, PAS, DEF', () => {
    const rating = computePlayerCardRatings({
      position: 'ATA',
      matchesPlayed: 0,
      wins: 0,
      goals: 0,
      assists: 0,
      saves: 0,
      cleanSheets: 0,
      mvpCount: 0,
      garcomCount: 0,
      xerifeCount: 0,
    });
    expect(rating.overall).toBe(65);
    expect(rating.attributes).toEqual({
      FIN: 65,
      PAS: 65,
      DEF: 65,
    });
    expect(Object.keys(rating.attributes)).toEqual(['FIN', 'PAS', 'DEF']);
  });

  it('weights overall by position (FIN/PAS/DEF) and clamps all values within 60..99', () => {
    const striker = computePlayerCardRatings({
      position: 'ATA',
      matchesPlayed: 10,
      wins: 8,
      goals: 22,
      assists: 5,
      saves: 0,
      cleanSheets: 0,
      mvpCount: 4,
      garcomCount: 0,
      xerifeCount: 0,
    });
    const keeper = computePlayerCardRatings({
      position: 'GOL',
      matchesPlayed: 10,
      wins: 8,
      goals: 0,
      assists: 1,
      saves: 70,
      cleanSheets: 6,
      mvpCount: 3,
      garcomCount: 0,
      xerifeCount: 2,
    });
    expect(striker.attributes.FIN).toBe(99);
    expect(striker.overall).toBeGreaterThanOrEqual(85);
    expect(striker.overall).toBeLessThanOrEqual(99);
    expect(keeper.attributes.DEF).toBeGreaterThanOrEqual(90);
    expect(keeper.overall).toBeGreaterThanOrEqual(85);
    expect(keeper.overall).toBeLessThanOrEqual(99);
  });

  it('boosts DEF with Xerife (capped at +12), PAS with Garçom (capped at +8), and OVR with MVP (capped at +4)', () => {
    const base = {
      position: 'ZAG' as const,
      matchesPlayed: 4,
      wins: 2,
      goals: 0,
      assists: 1,
      saves: 0,
      cleanSheets: 1,
      mvpCount: 0,
      garcomCount: 0,
      xerifeCount: 0,
    };

    const none = computePlayerCardRatings(base);
    const oneXerife = computePlayerCardRatings({ ...base, xerifeCount: 1 });
    const fourXerifes = computePlayerCardRatings({ ...base, xerifeCount: 4 });
    const oneGarcom = computePlayerCardRatings({ ...base, garcomCount: 1 });
    const fourGarcons = computePlayerCardRatings({ ...base, garcomCount: 4 });
    const oneMvp = computePlayerCardRatings({ ...base, mvpCount: 1 });
    const fourMvps = computePlayerCardRatings({ ...base, mvpCount: 4 });

    expect(oneXerife.attributes.DEF).toBe(none.attributes.DEF + 6);
    expect(fourXerifes.attributes.DEF).toBe(none.attributes.DEF + 12);
    expect(oneGarcom.attributes.PAS).toBe(none.attributes.PAS + 4);
    expect(fourGarcons.attributes.PAS).toBe(none.attributes.PAS + 8);
    expect(oneMvp.overall).toBe(none.overall + 2);
    expect(fourMvps.overall).toBe(none.overall + 4);
  });

  it('calculates LAT ratings with 15/35/50 weights and +5 DEF position bonus', () => {
    const baseStats = {
      matchesPlayed: 10,
      wins: 6,
      goals: 3,
      assists: 6,
      saves: 0,
      cleanSheets: 2,
      mvpCount: 0,
      garcomCount: 0,
      xerifeCount: 2,
    };
    const lat = computePlayerCardRatings({ position: 'LAT', ...baseStats });
    const mei = computePlayerCardRatings({ position: 'MEI', ...baseStats });
    const zag = computePlayerCardRatings({ position: 'ZAG', ...baseStats });

    expect(lat.attributes.DEF).toBe(mei.attributes.DEF + 5);
    expect(lat.attributes.DEF).toBe(zag.attributes.DEF - 3);

    const expectedOverall = Math.max(
      60,
      Math.min(
        99,
        Math.round(
          lat.attributes.FIN * 0.15 +
            lat.attributes.PAS * 0.35 +
            lat.attributes.DEF * 0.5
        )
      )
    );
    expect(lat.overall).toBe(expectedOverall);
  });

  it('unlocks all 6 achievements accurately with progress tracking', () => {
    const matches = [
      makeCompletedMatch('m1', '2026-10-01T20:00:00Z', 4, 0),
      makeCompletedMatch('m2', '2026-10-08T20:00:00Z', 2, 0),
      makeCompletedMatch('m3', '2026-10-15T20:00:00Z', 3, 0),
      makeCompletedMatch('m4', '2026-10-22T20:00:00Z', 1, 1),
      makeCompletedMatch('m5', '2026-10-29T20:00:00Z', 5, 2),
      makeCompletedMatch('m6', '2026-11-05T20:00:00Z', 3, 1),
    ];
    const stats: MatchPlayerStatRow[] = matches.map((m, idx) => ({
      id: `s${idx}`,
      match_id: m.id,
      member_id: 'mem1',
      side: 'A',
      goals: idx === 0 || idx === 4 ? 3 : 0, // 2 hat-tricks
      assists: 2, // 12 total assists
      own_goals: 0,
      saves: idx === 0 ? 9 : 0,
      clean_sheet: idx < 3, // 3 clean sheets
    }));

    const achievements = computeMemberAchievements({
      memberId: 'mem1',
      completedMatches: matches,
      memberStats: stats,
      bestStreak: 6,
      mvpCount: 3,
    });

    const byKey = Object.fromEntries(achievements.map((a) => [a.key, a]));
    expect(byKey.hat_trick.unlocked).toBe(true);
    expect(byKey.hat_trick.count).toBe(2);
    expect(byKey.invicto_5.unlocked).toBe(true);
    expect(byKey.rei_assistencia.unlocked).toBe(true);
    expect(byKey.fominha.unlocked).toBe(true);
    expect(byKey.craque_3x.unlocked).toBe(true);
    expect(byKey.muralha.unlocked).toBe(true);
  });
});
