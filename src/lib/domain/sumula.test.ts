import { describe, expect, it } from 'vitest';
import {
  buildGuestMemberProfile,
  buildInitialSumulaRows,
  filterAvailableSumulaMembers,
  filterNonGuestVoteTallies,
  getVotingEligibleParticipants,
  mergeMissingMembersIntoSumulaRows,
  moveSumulaPlayerToSide,
  resolveVotingStatusAfterSumulaSave,
  splitSumulaParticipantsBySide,
  syncOpenVotingWithMatchStatus,
} from './sumula';
import type { ComputedMemberProfile } from './compute-team-state';
import { DEFAULT_AVATAR_CONFIG } from '@/types/database';

function makeProfile(
  id: string,
  nickname: string,
  position: ComputedMemberProfile['member']['position'],
  displayName = nickname,
  isGuest = false
): ComputedMemberProfile {
  return {
    member: {
      id,
      teamId: 'team-1',
      userId: isGuest ? null : `u-${id}`,
      role: 'player',
      isGuest,
      isActive: true,
      displayName,
      nickname,
      position,
      avatar: DEFAULT_AVATAR_CONFIG,
      joinedAt: '2026-12-01T00:00:00Z',
      leftAt: null,
    },
    matchesPlayed: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    goals: 0,
    assists: 0,
    ownGoals: 0,
    saves: 0,
    cleanSheets: 0,
    totalXp: 0,
    level: 1,
    xpIntoLevel: 0,
    xpForNextLevel: 200,
    league: {
      id: 'varzea',
      label: 'Várzea',
      rarity: 'common',
      minXp: 0,
      maxXp: 499,
      icon: '🌱',
    },
    currentStreak: 0,
    bestStreak: 0,
    awards: { mvp: 0, garcom: 0, paredao: 0, bagre: 0 },
    attributes: { FIN: 50, PAS: 50, DRI: 50, DEF: 50, FIS: 50 },
    overall: 50,
    achievements: [],
  };
}

describe('sumula domain helpers', () => {
  it('preserves finished voting status when openVoting is false, and reopens when true', () => {
    expect(resolveVotingStatusAfterSumulaSave('finished', false)).toBe('finished');
    expect(resolveVotingStatusAfterSumulaSave('finished', true)).toBe('open');
    expect(resolveVotingStatusAfterSumulaSave('closed', true)).toBe('open');
    expect(resolveVotingStatusAfterSumulaSave('closed', false)).toBe('closed');
    expect(resolveVotingStatusAfterSumulaSave('open', false)).toBe('closed');
  });

  it('syncs openVoting checkbox when match.voting_status transitions externally', () => {
    expect(syncOpenVotingWithMatchStatus(true, 'finished')).toBe(false);
    expect(syncOpenVotingWithMatchStatus(false, 'open')).toBe(true);
    expect(syncOpenVotingWithMatchStatus(false, 'closed')).toBe(false);
    expect(syncOpenVotingWithMatchStatus(true, 'closed')).toBe(true);
  });

  it('builds initial rows marking existing stat participants as included and others as available to add', () => {
    const p1 = makeProfile('m1', 'João', 'ATA');
    const p2 = makeProfile('m2', 'Carlos', 'MEI');
    const rows = buildInitialSumulaRows(
      [p1, p2],
      [],
      [
        {
          id: 's1',
          match_id: 'match-1',
          member_id: 'm1',
          side: 'A',
          goals: 2,
          assists: 1,
          own_goals: 0,
          saves: 0,
          clean_sheet: false,
        },
      ]
    );

    expect(rows.m1.included).toBe(true);
    expect(rows.m1.goals).toBe(2);
    expect(rows.m2.included).toBe(false);
    expect(rows.m2.goals).toBe(0);
  });

  it('merges newly appearing team members without clobbering unsaved edits on existing rows', () => {
    const p1 = makeProfile('m1', 'João', 'ATA');
    const p2 = makeProfile('m2', 'NovoMembro', 'GOL');
    const current = buildInitialSumulaRows([p1], [], []);
    current.m1.goals = 3;
    current.m1.included = true;

    const merged = mergeMissingMembersIntoSumulaRows(current, [p1, p2], [], []);

    expect(merged.m1.goals).toBe(3);
    expect(merged.m2).toBeDefined();
    expect(merged.m2.included).toBe(false);
  });

  it('filters available (not included) members case-insensitively and accent-insensitively by nickname, displayName or position', () => {
    const p1 = makeProfile('m1', 'Joãozinho', 'ATA', 'João Silva');
    const p2 = makeProfile('m2', 'Vitor', 'GOL', 'Vitor Rocha');
    const p3 = makeProfile('m3', 'André', 'LAT', 'André Lima');
    const rows = buildInitialSumulaRows(
      [p1, p2, p3],
      [],
      [
        {
          id: 's1',
          match_id: 'match-1',
          member_id: 'm2',
          side: 'A',
          goals: 0,
          assists: 0,
          own_goals: 0,
          saves: 4,
          clean_sheet: true,
        },
      ]
    );

    expect(
      filterAvailableSumulaMembers([p1, p2, p3], rows, '').map((p) => p.member.id)
    ).toEqual(['m3', 'm1']);
    expect(
      filterAvailableSumulaMembers([p1, p2, p3], rows, 'joao').map((p) => p.member.id)
    ).toEqual(['m1']);
    expect(
      filterAvailableSumulaMembers([p1, p2, p3], rows, 'lat').map((p) => p.member.id)
    ).toEqual(['m3']);
    expect(
      filterAvailableSumulaMembers([p1, p2, p3], rows, 'silva').map((p) => p.member.id)
    ).toEqual(['m1']);
  });

  it('splits included participants into teamA and teamB columns ignoring non-included members', () => {
    const p1 = makeProfile('m1', 'João', 'ATA');
    const p2 = makeProfile('m2', 'Carlos', 'MEI');
    const p3 = makeProfile('m3', 'Pedro', 'GOL', 'Pedro', true);
    const rows = buildInitialSumulaRows(
      [p1, p2, p3],
      [],
      [
        { id: 's1', match_id: 'match-1', member_id: 'm1', side: 'A', goals: 1, assists: 0, own_goals: 0, saves: 0, clean_sheet: false },
        { id: 's2', match_id: 'match-1', member_id: 'm3', side: 'B', goals: 0, assists: 0, own_goals: 0, saves: 3, clean_sheet: false },
      ]
    );

    const { teamA, teamB } = splitSumulaParticipantsBySide([p1, p2, p3], rows);

    expect(teamA.map((p) => p.member.id)).toEqual(['m1']);
    expect(teamB.map((p) => p.member.id)).toEqual(['m3']);
  });

  it('moves a player to the target side and marks them included without mutating other rows', () => {
    const p1 = makeProfile('m1', 'João', 'ATA');
    const p2 = makeProfile('m2', 'Carlos', 'MEI');
    const rows = buildInitialSumulaRows([p1, p2], [], [
      { id: 's1', match_id: 'match-1', member_id: 'm1', side: 'A', goals: 2, assists: 0, own_goals: 0, saves: 0, clean_sheet: false },
    ]);

    const movedExisting = moveSumulaPlayerToSide(rows, 'm1', 'B');
    expect(movedExisting.m1.side).toBe('B');
    expect(movedExisting.m1.goals).toBe(2);
    expect(movedExisting.m1.included).toBe(true);
    expect(rows.m1.side).toBe('A'); // immutable

    const droppedAvailable = moveSumulaPlayerToSide(movedExisting, 'm2', 'A');
    expect(droppedAvailable.m2.included).toBe(true);
    expect(droppedAvailable.m2.side).toBe('A');
    expect(droppedAvailable.m1.side).toBe('B');
  });

  it('builds a valid active guest profile for immediate insertion into the sumula', () => {
    const guest = buildGuestMemberProfile({
      id: 'guest-99',
      teamId: 'team-1',
      name: 'Zé da Quadra',
      position: 'ATA',
      avatar: { ...DEFAULT_AVATAR_CONFIG, bg: '#FF9600' },
      joinedAt: '2026-12-17T14:00:00Z',
    });

    expect(guest.member.id).toBe('guest-99');
    expect(guest.member.isGuest).toBe(true);
    expect(guest.member.isActive).toBe(true);
    expect(guest.member.userId).toBeNull();
    expect(guest.member.nickname).toBe('Zé da Quadra');
    expect(guest.member.position).toBe('ATA');
    expect(guest.overall).toBeGreaterThanOrEqual(40);
  });

  it('excludes guest players from post-match voting participants', () => {
    const regular = makeProfile('m1', 'João', 'ATA', 'João', false);
    const guest = makeProfile('g1', 'Avulso', 'CORINGA', 'Avulso', true);
    const stat = {
      id: 's1',
      match_id: 'match-1',
      member_id: 'm1',
      side: 'A' as const,
      goals: 1,
      assists: 0,
      own_goals: 0,
      saves: 0,
      clean_sheet: false,
    };

    const eligible = getVotingEligibleParticipants([
      { member: regular.member, stat },
      { member: guest.member, stat: { ...stat, id: 's2', member_id: 'g1' } },
    ]);

    expect(eligible.map((e) => e.member.id)).toEqual(['m1']);
  });

  it('filters out stale vote tallies targeting guest members', () => {
    const members = [
      { id: 'm1', is_guest: false },
      { id: 'g1', is_guest: true },
    ];
    const tallies = [
      { match_id: 'match-1', category: 'mvp' as const, nominee_member_id: 'g1', vote_count: 5 },
      { match_id: 'match-1', category: 'mvp' as const, nominee_member_id: 'm1', vote_count: 3 },
    ];

    expect(filterNonGuestVoteTallies(tallies, members)).toEqual([tallies[1]]);
  });
});
