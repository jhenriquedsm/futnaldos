import { describe, expect, it } from 'vitest';
import {
  OVERDUE_GRACE_MS,
  isScheduledMatchOverdue,
  partitionScheduledMatches,
} from './match-schedule';
import type { MatchRow } from '@/types/database';

function makeMatch(
  overrides: Partial<MatchRow> & { id: string; played_at: string }
): MatchRow {
  return {
    team_id: 'team-1',
    mode: 'racha',
    status: 'scheduled',
    location: 'Arena',
    team_a_name: 'Time Coletes',
    team_b_name: 'Sem Colete',
    score_a: 0,
    score_b: 0,
    voting_status: 'closed',
    created_by: 'user-1',
    created_at: '2026-12-01T12:00:00Z',
    ...overrides,
  };
}

describe('match-schedule', () => {
  const now = new Date('2026-12-16T16:45:00Z'); // 13:45 BRT

  it('prioritizes today match (day 16) over unclosed past match (day 15) and keeps day 15 visible', () => {
    const day15 = makeMatch({ id: 'm-15', played_at: '2026-12-15T23:00:00Z' });
    const day16 = makeMatch({ id: 'm-16', played_at: '2026-12-16T23:00:00Z' });
    const done = makeMatch({
      id: 'm-done',
      status: 'completed',
      played_at: '2026-12-10T23:00:00Z',
    });

    const res = partitionScheduledMatches([day15, day16, done], now);

    expect(res.featuredMatch?.id).toBe('m-16');
    expect(res.featuredIsOverdue).toBe(false);
    expect(res.upcoming.map((m) => m.id)).toEqual(['m-16']);
    expect(res.overdue.map((m) => m.id)).toEqual(['m-15']);
    expect(res.secondaryScheduled).toEqual([{ match: day15, isOverdue: true }]);
    expect(res.pendingOtherCount).toBe(1);
  });

  it('treats a match within the 4-hour grace window as upcoming and older than 4h as overdue', () => {
    const insideGrace = makeMatch({
      id: 'm-recent',
      played_at: new Date(now.getTime() - OVERDUE_GRACE_MS + 60_000).toISOString(),
    });
    const outsideGrace = makeMatch({
      id: 'm-old',
      played_at: new Date(now.getTime() - OVERDUE_GRACE_MS - 60_000).toISOString(),
    });

    expect(isScheduledMatchOverdue(insideGrace, now)).toBe(false);
    expect(isScheduledMatchOverdue(outsideGrace, now)).toBe(true);
  });

  it('keeps additional future scheduled matches in secondaryScheduled sorted ascending', () => {
    const day16 = makeMatch({ id: 'm-16', played_at: '2026-12-16T23:00:00Z' });
    const day23 = makeMatch({ id: 'm-23', played_at: '2026-12-23T23:00:00Z' });
    const day30 = makeMatch({ id: 'm-30', played_at: '2026-12-30T23:00:00Z' });

    const res = partitionScheduledMatches([day30, day16, day23], now);

    expect(res.featuredMatch?.id).toBe('m-16');
    expect(res.secondaryScheduled.map((x) => [x.match.id, x.isOverdue])).toEqual([
      ['m-23', false],
      ['m-30', false],
    ]);
    expect(res.pendingOtherCount).toBe(0);
  });

  it('falls back to most recent overdue match when no upcoming matches exist', () => {
    const day10 = makeMatch({ id: 'm-10', played_at: '2026-12-10T23:00:00Z' });
    const day15 = makeMatch({ id: 'm-15', played_at: '2026-12-15T23:00:00Z' });

    const res = partitionScheduledMatches([day10, day15], now);

    expect(res.featuredMatch?.id).toBe('m-15');
    expect(res.featuredIsOverdue).toBe(true);
    expect(res.secondaryScheduled).toEqual([{ match: day10, isOverdue: true }]);
    expect(res.pendingOtherCount).toBe(1);
  });

  it('returns empty state after deleting the only scheduled match', () => {
    const res = partitionScheduledMatches([], now);
    expect(res.featuredMatch).toBeNull();
    expect(res.featuredIsOverdue).toBe(false);
    expect(res.secondaryScheduled).toEqual([]);
    expect(res.pendingOtherCount).toBe(0);
  });
});
