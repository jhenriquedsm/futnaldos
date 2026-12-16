import type { ComputedMemberProfile } from './compute-team-state';
import type {
  MatchAttendanceRow,
  MatchPlayerStatRow,
  MatchSide,
  VotingStatus,
} from '@/types/database';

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
