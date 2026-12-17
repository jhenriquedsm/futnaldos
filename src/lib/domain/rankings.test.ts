import { describe, expect, it } from 'vitest';
import { computeHeadToHead, computeRankings } from './rankings';
import { DEFAULT_AVATAR_CONFIG, type MatchPlayerStatRow, type MatchRow, type NormalizedMember } from '@/types/database';
import type { ComputedMemberProfile } from './compute-team-state';

function makeComputedMember(
  id: string,
  overrides: Partial<ComputedMemberProfile> = {},
  memberOverrides: Partial<NormalizedMember> = {}
): ComputedMemberProfile {
  return {
    member: {
      id,
      teamId: 't1',
      userId: memberOverrides.isGuest ? null : `u-${id}`,
      role: 'player',
      isGuest: false,
      isActive: true,
      displayName: id,
      nickname: id,
      position: 'ATA',
      avatar: DEFAULT_AVATAR_CONFIG,
      joinedAt: '2026-01-01T00:00:00Z',
      leftAt: null,
      ...memberOverrides,
    },
    matchesPlayed: 4,
    wins: 3,
    draws: 0,
    losses: 1,
    goals: 5,
    assists: 2,
    ownGoals: 0,
    saves: 0,
    cleanSheets: 0,
    totalXp: 500,
    level: 3,
    xpIntoLevel: 100,
    xpForNextLevel: 200,
    league: { id: 'serie_c', label: 'Série C', rarity: 'rare', minXp: 500, maxXp: 1499, icon: '🥉' },
    currentStreak: 2,
    bestStreak: 3,
    awards: { mvp: 1, garcom: 0, paredao: 0, bagre: 0 },
    overall: 78,
    attributes: { FIN: 80, PAS: 72, DRI: 78, DEF: 62, FIS: 75 },
    achievements: [],
    ...overrides,
  };
}

describe('rankings & head-to-head engine', () => {
  it('excludes guests and inactive members by default, includes guests when toggled, and requires >= 3 matches for aproveitamento', () => {
    const regular = makeComputedMember('Vitinho', { matchesPlayed: 4, wins: 3, draws: 1, losses: 0, goals: 8, assists: 3, totalXp: 900 });
    const newbie = makeComputedMember('Novato', { matchesPlayed: 2, wins: 2, draws: 0, losses: 0, goals: 4, assists: 1, totalXp: 300 });
    const guest = makeComputedMember(
      'Avulso',
      { matchesPlayed: 4, wins: 4, draws: 0, losses: 0, goals: 10, assists: 5, totalXp: 1100 },
      { isGuest: true }
    );
    const former = makeComputedMember(
      'ExMembro',
      { matchesPlayed: 6, wins: 6, draws: 0, losses: 0, goals: 15, assists: 8, totalXp: 1500 },
      { isActive: false, leftAt: '2026-11-01T00:00:00Z' }
    );

    const defaultRank = computeRankings([regular, newbie, guest, former], { includeGuests: false });
    expect(defaultRank.artilheiros.map((r) => r.memberId)).toEqual(['Vitinho', 'Novato']);
    // Aproveitamento requires >= 3 matches, so Novato (2 jogos) does not qualify
    expect(defaultRank.aproveitamento.map((r) => r.memberId)).toEqual(['Vitinho']);
    expect(defaultRank.aproveitamento[0].value).toBe(83); // (3*3 + 1) / 12 = 83.3% -> 83

    const withGuests = computeRankings([regular, newbie, guest, former], { includeGuests: true });
    expect(withGuests.artilheiros.map((r) => r.memberId)).toEqual(['Avulso', 'Vitinho', 'Novato']);
    // Former inactive member stays excluded even when includeGuests is true
    expect(withGuests.artilheiros.find((r) => r.memberId === 'ExMembro')).toBeUndefined();
  });

  it('ranks Xerife by Xerife (paredao) awards won, tie-breaking by cleanSheets and matchesPlayed', () => {
    const xerifao = makeComputedMember('Thiago', {
      matchesPlayed: 5,
      cleanSheets: 2,
      awards: { mvp: 0, garcom: 0, paredao: 3, bagre: 0 },
    }, { position: 'ZAG' });
    const xerife = makeComputedMember('Lucas', {
      matchesPlayed: 4,
      cleanSheets: 1,
      awards: { mvp: 0, garcom: 0, paredao: 1, bagre: 0 },
    }, { position: 'LAT' });
    const semPremio = makeComputedMember('Goleiro', {
      matchesPlayed: 6,
      saves: 20,
      cleanSheets: 3,
      awards: { mvp: 0, garcom: 0, paredao: 0, bagre: 0 },
    }, { position: 'GOL' });

    const rank = computeRankings([semPremio, xerife, xerifao]);

    expect(rank.xerife.map((r) => r.memberId)).toEqual(['Thiago', 'Lucas']);
    expect(rank.xerife[0].value).toBe(3);
    expect(rank.xerife[0].badge).toBe('🛡️ Xerifão');
    expect(rank.xerife[1].value).toBe(1);
    expect(rank.xerife[1].badge).toBe('🛡️ Xerife');
  });

  it('computes head-to-head only on opposite sides in completed racha matches and flags fregues when diff >= 3', () => {
    const matches: MatchRow[] = [
      { id: 'm1', team_id: 't1', mode: 'racha', status: 'completed', played_at: '2026-10-01T20:00:00Z', location: '', team_a_name: 'A', team_b_name: 'B', score_a: 3, score_b: 1, voting_status: 'closed', created_by: 'u1', created_at: '' },
      { id: 'm2', team_id: 't1', mode: 'racha', status: 'completed', played_at: '2026-10-08T20:00:00Z', location: '', team_a_name: 'A', team_b_name: 'B', score_a: 4, score_b: 2, voting_status: 'closed', created_by: 'u1', created_at: '' },
      { id: 'm3', team_id: 't1', mode: 'racha', status: 'completed', played_at: '2026-10-15T20:00:00Z', location: '', team_a_name: 'A', team_b_name: 'B', score_a: 2, score_b: 0, voting_status: 'closed', created_by: 'u1', created_at: '' },
      { id: 'm4', team_id: 't1', mode: 'racha', status: 'completed', played_at: '2026-10-22T20:00:00Z', location: '', team_a_name: 'A', team_b_name: 'B', score_a: 2, score_b: 2, voting_status: 'closed', created_by: 'u1', created_at: '' },
      // Same side (should be ignored)
      { id: 'm5', team_id: 't1', mode: 'racha', status: 'completed', played_at: '2026-10-29T20:00:00Z', location: '', team_a_name: 'A', team_b_name: 'B', score_a: 5, score_b: 0, voting_status: 'closed', created_by: 'u1', created_at: '' },
      // Adversario mode (should be ignored)
      { id: 'm6', team_id: 't1', mode: 'adversario', status: 'completed', played_at: '2026-11-05T20:00:00Z', location: '', team_a_name: 'Fut', team_b_name: 'Adv', score_a: 3, score_b: 0, voting_status: 'closed', created_by: 'u1', created_at: '' },
    ];

    const stats: MatchPlayerStatRow[] = [
      { id: '1', match_id: 'm1', member_id: 'p1', side: 'A', goals: 2, assists: 0, own_goals: 0, saves: 0, clean_sheet: false },
      { id: '2', match_id: 'm1', member_id: 'p2', side: 'B', goals: 1, assists: 0, own_goals: 0, saves: 0, clean_sheet: false },
      { id: '3', match_id: 'm2', member_id: 'p1', side: 'A', goals: 1, assists: 0, own_goals: 0, saves: 0, clean_sheet: false },
      { id: '4', match_id: 'm2', member_id: 'p2', side: 'B', goals: 2, assists: 0, own_goals: 0, saves: 0, clean_sheet: false },
      { id: '5', match_id: 'm3', member_id: 'p1', side: 'A', goals: 2, assists: 0, own_goals: 0, saves: 0, clean_sheet: false },
      { id: '6', match_id: 'm3', member_id: 'p2', side: 'B', goals: 0, assists: 0, own_goals: 0, saves: 0, clean_sheet: false },
      { id: '7', match_id: 'm4', member_id: 'p1', side: 'A', goals: 1, assists: 0, own_goals: 0, saves: 0, clean_sheet: false },
      { id: '8', match_id: 'm4', member_id: 'p2', side: 'B', goals: 1, assists: 0, own_goals: 0, saves: 0, clean_sheet: false },
      { id: '9', match_id: 'm5', member_id: 'p1', side: 'A', goals: 3, assists: 0, own_goals: 0, saves: 0, clean_sheet: false },
      { id: '10', match_id: 'm5', member_id: 'p2', side: 'A', goals: 2, assists: 0, own_goals: 0, saves: 0, clean_sheet: false },
      { id: '11', match_id: 'm6', member_id: 'p1', side: 'A', goals: 1, assists: 0, own_goals: 0, saves: 0, clean_sheet: false },
      { id: '12', match_id: 'm6', member_id: 'p2', side: 'A', goals: 1, assists: 0, own_goals: 0, saves: 0, clean_sheet: false },
    ];

    const h2h = computeHeadToHead('p1', 'p2', matches, stats);
    expect(h2h.totalMatches).toBe(4);
    expect(h2h.winsA).toBe(3);
    expect(h2h.winsB).toBe(0);
    expect(h2h.draws).toBe(1);
    expect(h2h.goalsA).toBe(6);
    expect(h2h.goalsB).toBe(4);
    expect(h2h.freguesSide).toBe('B');
  });
});
