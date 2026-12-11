import { describe, expect, it } from 'vitest';
import {
  computeMemberXpAndStreak,
  getLeagueFromXp,
  getLevelFromXp,
  getMatchAwardWinners,
} from './xp';
import type { MatchPlayerStatRow, MatchRow, VoteTallyRow } from '@/types/database';

function makeMatch(overrides: Partial<MatchRow> = {}): MatchRow {
  return {
    id: 'm1',
    team_id: 't1',
    mode: 'racha',
    status: 'completed',
    played_at: '2026-12-01T20:00:00Z',
    location: 'Arena Sul',
    team_a_name: 'Time Coletes',
    team_b_name: 'Sem Colete',
    score_a: 3,
    score_b: 1,
    voting_status: 'closed',
    created_by: 'u1',
    created_at: '2026-12-01T20:00:00Z',
    ...overrides,
  };
}

function makeStat(overrides: Partial<MatchPlayerStatRow> = {}): MatchPlayerStatRow {
  return {
    id: 's1',
    match_id: 'm1',
    member_id: 'mem1',
    side: 'A',
    goals: 0,
    assists: 0,
    own_goals: 0,
    saves: 0,
    clean_sheet: false,
    ...overrides,
  };
}

describe('xp & streak engine', () => {
  it('returns level 1, varzea/common, 0 XP and 0 streak when member has no matches', () => {
    const res = computeMemberXpAndStreak('mem1', [], [], []);
    expect(res.totalXp).toBe(0);
    expect(res.level).toBe(1);
    expect(res.xpIntoLevel).toBe(0);
    expect(res.xpForNextLevel).toBe(200);
    expect(res.league.id).toBe('varzea');
    expect(res.league.rarity).toBe('common');
    expect(res.currentStreak).toBe(0);
    expect(res.bestStreak).toBe(0);
  });

  it('calculates base presence, victory, goals, assists, saves cap and clean sheet XP', () => {
    const matches = [makeMatch({ id: 'm1', score_a: 4, score_b: 0 })];
    const stats = [
      makeStat({
        match_id: 'm1',
        member_id: 'mem1',
        side: 'A',
        goals: 2, // +100
        assists: 1, // +35
        saves: 10, // capped at +40
        clean_sheet: true, // +30
      }),
    ];
    // presence (40) + win (40) + goals (100) + assist (35) + saves cap (40) + clean sheet (30) = 285
    const res = computeMemberXpAndStreak('mem1', matches, stats, []);
    expect(res.totalXp).toBe(285);
    expect(res.level).toBe(2);
    expect(res.xpIntoLevel).toBe(85);
  });

  it('floors match XP at 0 when own goals exceed earned XP', () => {
    const matches = [makeMatch({ id: 'm1', score_a: 0, score_b: 4 })];
    const stats = [
      makeStat({
        match_id: 'm1',
        member_id: 'mem1',
        side: 'A',
        own_goals: 4, // 40 presence - 60 = -20 -> floor 0
      }),
    ];
    const res = computeMemberXpAndStreak('mem1', matches, stats, []);
    expect(res.totalXp).toBe(0);
  });

  it('applies 1.2x streak bonus starting on the 3rd consecutive team match', () => {
    const matches = [
      makeMatch({ id: 'm1', played_at: '2026-11-10T20:00:00Z', score_a: 1, score_b: 1 }), // draw: 40+15=55
      makeMatch({ id: 'm2', played_at: '2026-11-17T20:00:00Z', score_a: 1, score_b: 1 }), // draw: 55
      makeMatch({ id: 'm3', played_at: '2026-11-24T20:00:00Z', score_a: 1, score_b: 1 }), // streak 3 -> round(55*1.2)=66
    ];
    const stats = matches.map((m, i) =>
      makeStat({ id: `s${i}`, match_id: m.id, member_id: 'mem1', side: 'A' })
    );
    const res = computeMemberXpAndStreak('mem1', matches, stats, []);
    expect(res.totalXp).toBe(55 + 55 + 66);
    expect(res.currentStreak).toBe(3);
    expect(res.bestStreak).toBe(3);
  });

  it('awards voting XP only when voting_status is finished and handles ties in 1st place', () => {
    const mOpen = makeMatch({ id: 'm1', played_at: '2026-11-10T20:00:00Z', voting_status: 'open', score_a: 1, score_b: 2 });
    const mFinished = makeMatch({ id: 'm2', played_at: '2026-11-17T20:00:00Z', voting_status: 'finished', score_a: 1, score_b: 2 });
    const stats = [
      makeStat({ id: 's1', match_id: 'm1', member_id: 'mem1', side: 'A' }),
      makeStat({ id: 's2', match_id: 'm2', member_id: 'mem1', side: 'A' }),
    ];
    const tallies: VoteTallyRow[] = [
      { match_id: 'm1', category: 'mvp', nominee_member_id: 'mem1', vote_count: 5 }, // ignored: still open
      { match_id: 'm2', category: 'mvp', nominee_member_id: 'mem1', vote_count: 4 },
      { match_id: 'm2', category: 'mvp', nominee_member_id: 'mem2', vote_count: 4 }, // tie! both win
      { match_id: 'm2', category: 'bagre', nominee_member_id: 'mem1', vote_count: 3 },
    ];

    const winnersM1 = getMatchAwardWinners(mOpen, tallies);
    expect(winnersM1.mvp).toEqual([]);

    const winnersM2 = getMatchAwardWinners(mFinished, tallies);
    expect(winnersM2.mvp).toEqual(['mem1', 'mem2']);
    expect(winnersM2.bagre).toEqual(['mem1']);

    // m1: 40 presence (loss). m2: 40 presence + 100 mvp + 10 bagre = 150. Total = 190
    const res = computeMemberXpAndStreak('mem1', [mOpen, mFinished], stats, tallies);
    expect(res.totalXp).toBe(190);
    expect(res.awards.mvp).toBe(1);
    expect(res.awards.bagre).toBe(1);
  });

  it('maps XP thresholds accurately to all 5 leagues and rarities', () => {
    expect(getLeagueFromXp(0)).toMatchObject({ id: 'varzea', rarity: 'common' });
    expect(getLeagueFromXp(499)).toMatchObject({ id: 'varzea', rarity: 'common' });
    expect(getLeagueFromXp(500)).toMatchObject({ id: 'serie_c', rarity: 'rare' });
    expect(getLeagueFromXp(1500)).toMatchObject({ id: 'serie_b', rarity: 'rare' });
    expect(getLeagueFromXp(3000)).toMatchObject({ id: 'serie_a', rarity: 'epic' });
    expect(getLeagueFromXp(6000)).toMatchObject({ id: 'lenda', rarity: 'legend' });
    expect(getLevelFromXp(450)).toEqual({ level: 3, xpIntoLevel: 50, xpForNextLevel: 200 });
  });
});
