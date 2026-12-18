import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_AVATAR_CONFIG, type MatchRow, type NormalizedMember } from '@/types/database';

vi.mock('next/link', () => ({
  default: ({
    children,
    className,
    href,
  }: {
    children: React.ReactNode;
    className?: string;
    href: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

import { MatchCard } from './MatchCard';

describe('MatchCard responsive overflow guards', () => {
  it('uses minmax(0,1fr) score grid, wrapping badges, and line-clamped scorers list', () => {
    const member: NormalizedMember = {
      id: 'm1',
      teamId: 't1',
      userId: 'u1',
      role: 'player',
      isGuest: false,
      isActive: true,
      displayName: 'Ronaldinho da Quarta FC',
      nickname: 'Ronaldinho da Quarta FC',
      position: 'ATA',
      avatar: DEFAULT_AVATAR_CONFIG,
      joinedAt: '2026-12-01T00:00:00Z',
      leftAt: null,
    };
    const match: MatchRow = {
      id: 'match-1',
      team_id: 't1',
      mode: 'racha',
      status: 'completed',
      played_at: '2026-12-17T23:00:00Z',
      location: 'Arena Society Central',
      team_a_name: 'Time Coletes Amarelos',
      team_b_name: 'Sem Colete Futebol Clube',
      score_a: 10,
      score_b: 8,
      voting_status: 'finished',
      created_by: 'u1',
      created_at: '2026-12-17T12:00:00Z',
    };

    const html = renderToStaticMarkup(
      <MatchCard
        teamId="t1"
        match={match}
        membersById={new Map([[member.id, member]])}
        stats={[
          {
            id: 's1',
            match_id: 'match-1',
            member_id: 'm1',
            side: 'A',
            goals: 3,
            assists: 1,
            own_goals: 0,
            saves: 0,
            clean_sheet: false,
          },
        ]}
        tallies={[
          {
            match_id: 'match-1',
            category: 'mvp',
            nominee_member_id: 'm1',
            vote_count: 4,
          },
        ]}
      />
    );

    expect(html).toContain('grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]');
    expect(html).toContain('whitespace-nowrap');
    expect(html).toContain('fn-badge-wrap');
    expect(html).toContain('line-clamp-2');
  });
});
