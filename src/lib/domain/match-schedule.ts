import type { MatchRow } from '@/types/database';

export const OVERDUE_GRACE_MS = 4 * 60 * 60 * 1000;

export interface ScheduledMatchPartition {
  upcoming: MatchRow[];
  overdue: MatchRow[];
  featuredMatch: MatchRow | null;
  featuredIsOverdue: boolean;
  secondaryScheduled: Array<{ match: MatchRow; isOverdue: boolean }>;
  pendingOtherCount: number;
}

export function isScheduledMatchOverdue(
  match: Pick<MatchRow, 'played_at'>,
  now: Date = new Date()
): boolean {
  return new Date(match.played_at).getTime() < now.getTime() - OVERDUE_GRACE_MS;
}

export function partitionScheduledMatches(
  matches: MatchRow[],
  now: Date = new Date()
): ScheduledMatchPartition {
  const scheduled = matches.filter((m) => m.status === 'scheduled');

  const upcoming = scheduled
    .filter((m) => !isScheduledMatchOverdue(m, now))
    .sort((a, b) => new Date(a.played_at).getTime() - new Date(b.played_at).getTime());

  const overdue = scheduled
    .filter((m) => isScheduledMatchOverdue(m, now))
    .sort((a, b) => new Date(b.played_at).getTime() - new Date(a.played_at).getTime());

  const featuredMatch = upcoming[0] ?? overdue[0] ?? null;
  const featuredIsOverdue = upcoming.length === 0 && overdue.length > 0;

  const secondaryUpcoming = upcoming
    .slice(1)
    .map((match) => ({ match, isOverdue: false }));
  const secondaryOverdue = (upcoming.length > 0 ? overdue : overdue.slice(1)).map(
    (match) => ({ match, isOverdue: true })
  );

  const secondaryScheduled = [...secondaryUpcoming, ...secondaryOverdue];
  const pendingOtherCount = secondaryOverdue.length;

  return {
    upcoming,
    overdue,
    featuredMatch,
    featuredIsOverdue,
    secondaryScheduled,
    pendingOtherCount,
  };
}
