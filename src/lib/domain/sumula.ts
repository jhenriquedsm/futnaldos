import type { ComputedMemberProfile } from './compute-team-state';
import { computePlayerCardRatings } from './player-card';
import { LEAGUES, XP_PER_LEVEL } from './xp';
import type {
  AvatarConfig,
  MatchAttendanceRow,
  MatchPlayerStatRow,
  MatchSide,
  NormalizedMember,
  PlayerPosition,
  VoteTallyRow,
  VotingStatus,
} from '@/types/database';

export interface CreatedGuestMember {
  id: string;
  teamId: string;
  name: string;
  position: PlayerPosition;
  avatar: AvatarConfig;
  joinedAt: string;
}

export interface EditablePlayerRow {
  memberId: string;
  included: boolean;
  side: MatchSide;
  goals: number;
  assists: number;
  ownGoals: number;
  saves: number;
  cleanSheet: boolean;
}

export function resolveVotingStatusAfterSumulaSave(
  currentStatus: VotingStatus,
  openVoting: boolean
): VotingStatus {
  if (openVoting) return 'open';
  if (currentStatus === 'finished') return 'finished';
  return 'closed';
}

export function syncOpenVotingWithMatchStatus(
  currentOpenVoting: boolean,
  matchVotingStatus: VotingStatus
): boolean {
  if (matchVotingStatus === 'finished') return false;
  if (matchVotingStatus === 'open') return true;
  return currentOpenVoting;
}

export function buildInitialSumulaRows(
  profiles: ComputedMemberProfile[],
  attendance: MatchAttendanceRow[],
  existingStats: MatchPlayerStatRow[]
): Record<string, EditablePlayerRow> {
  const statMap = new Map(existingStats.map((s) => [s.member_id, s]));
  const attMap = new Map(attendance.map((a) => [a.member_id, a]));
  const hasExisting = existingStats.length > 0;
  const out: Record<string, EditablePlayerRow> = {};

  profiles.forEach((p, idx) => {
    const st = statMap.get(p.member.id);
    const att = attMap.get(p.member.id);
    const included = hasExisting
      ? Boolean(st)
      : att
      ? att.status === 'yes'
      : true;
    const side: MatchSide =
      st?.side ?? att?.assigned_side ?? (idx % 2 === 0 ? 'A' : 'B');

    out[p.member.id] = {
      memberId: p.member.id,
      included,
      side,
      goals: st?.goals ?? 0,
      assists: st?.assists ?? 0,
      ownGoals: st?.own_goals ?? 0,
      saves: st?.saves ?? 0,
      cleanSheet: st?.clean_sheet ?? false,
    };
  });

  return out;
}

export function mergeMissingMembersIntoSumulaRows(
  currentRows: Record<string, EditablePlayerRow>,
  profiles: ComputedMemberProfile[],
  attendance: MatchAttendanceRow[],
  existingStats: MatchPlayerStatRow[]
): Record<string, EditablePlayerRow> {
  const missing = profiles.filter((p) => !(p.member.id in currentRows));
  if (missing.length === 0) return currentRows;

  const statMap = new Map(existingStats.map((s) => [s.member_id, s]));
  const attMap = new Map(attendance.map((a) => [a.member_id, a]));
  const hasAnyIncluded =
    existingStats.length > 0 ||
    Object.values(currentRows).some((r) => r.included);

  const next: Record<string, EditablePlayerRow> = { ...currentRows };
  let offset = Object.keys(currentRows).length;

  for (const p of missing) {
    const st = statMap.get(p.member.id);
    const att = attMap.get(p.member.id);
    const included = hasAnyIncluded
      ? Boolean(st)
      : att
      ? att.status === 'yes'
      : false;
    const side: MatchSide =
      st?.side ?? att?.assigned_side ?? (offset % 2 === 0 ? 'A' : 'B');

    next[p.member.id] = {
      memberId: p.member.id,
      included,
      side,
      goals: st?.goals ?? 0,
      assists: st?.assists ?? 0,
      ownGoals: st?.own_goals ?? 0,
      saves: st?.saves ?? 0,
      cleanSheet: st?.clean_sheet ?? false,
    };
    offset += 1;
  }

  return next;
}

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function filterAvailableSumulaMembers(
  profiles: ComputedMemberProfile[],
  rows: Record<string, EditablePlayerRow>,
  query: string
): ComputedMemberProfile[] {
  const normalizedQuery = normalizeSearchText(query);

  return profiles
    .filter((p) => {
      const row = rows[p.member.id];
      if (!row || row.included) return false;
      if (!normalizedQuery) return true;

      const haystack = normalizeSearchText(
        `${p.member.nickname} ${p.member.displayName} ${p.member.position}`
      );
      return haystack.includes(normalizedQuery);
    })
    .sort((a, b) => a.member.nickname.localeCompare(b.member.nickname, 'pt-BR'));
}

export function splitSumulaParticipantsBySide(
  profiles: ComputedMemberProfile[],
  rows: Record<string, EditablePlayerRow>
): { teamA: ComputedMemberProfile[]; teamB: ComputedMemberProfile[] } {
  const teamA: ComputedMemberProfile[] = [];
  const teamB: ComputedMemberProfile[] = [];

  for (const p of profiles) {
    const row = rows[p.member.id];
    if (!row || !row.included) continue;
    if (row.side === 'B') teamB.push(p);
    else teamA.push(p);
  }

  return { teamA, teamB };
}

export function moveSumulaPlayerToSide(
  rows: Record<string, EditablePlayerRow>,
  memberId: string,
  side: MatchSide
): Record<string, EditablePlayerRow> {
  const existing = rows[memberId];
  const updated: EditablePlayerRow = existing
    ? { ...existing, included: true, side }
    : {
        memberId,
        included: true,
        side,
        goals: 0,
        assists: 0,
        ownGoals: 0,
        saves: 0,
        cleanSheet: false,
      };

  return {
    ...rows,
    [memberId]: updated,
  };
}

export function buildGuestMemberProfile(
  guest: CreatedGuestMember
): ComputedMemberProfile {
  const rating = computePlayerCardRatings({
    position: guest.position,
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

  const member: NormalizedMember = {
    id: guest.id,
    teamId: guest.teamId,
    userId: null,
    role: 'player',
    isGuest: true,
    isActive: true,
    displayName: guest.name,
    nickname: guest.name,
    position: guest.position,
    avatar: guest.avatar,
    joinedAt: guest.joinedAt,
    leftAt: null,
  };

  return {
    member,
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
    xpForNextLevel: XP_PER_LEVEL,
    league: LEAGUES[0],
    currentStreak: 0,
    bestStreak: 0,
    awards: { mvp: 0, garcom: 0, paredao: 0, bagre: 0 },
    overall: rating.overall,
    attributes: rating.attributes,
    achievements: [],
  };
}

export function getVotingEligibleParticipants<
  T extends { member: Pick<NormalizedMember, 'isGuest'> }
>(participants: T[]): T[] {
  return participants.filter((p) => !p.member.isGuest);
}

export function filterNonGuestVoteTallies(
  tallies: VoteTallyRow[],
  members: Array<{ id: string; is_guest: boolean }>
): VoteTallyRow[] {
  const guestIds = new Set(members.filter((m) => m.is_guest).map((m) => m.id));
  if (guestIds.size === 0) return tallies;
  return tallies.filter((t) => !guestIds.has(t.nominee_member_id));
}
