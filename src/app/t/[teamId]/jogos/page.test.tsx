import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_AVATAR_CONFIG, DEFAULT_CREST_CONFIG } from '@/types/database';

const { loadTeamContextMock } = vi.hoisted(() => ({
  loadTeamContextMock: vi.fn(),
}));

vi.mock('@/lib/data/team-queries', () => ({
  loadTeamContext: loadTeamContextMock,
}));

vi.mock('next/link', () => ({
  default: ({ children }: { children: React.ReactNode }) => children,
}));

import { BalancedDrawWidget } from '@/components/match/BalancedDrawWidget';
import { DeleteMatchButton } from '@/components/match/DeleteMatchButton';
import MatchesPage from './page';

function findElementsByType(
  node: React.ReactNode,
  targetType: unknown,
  found: React.ReactElement[] = []
): React.ReactElement[] {
  if (!node) return found;
  if (Array.isArray(node)) {
    for (const child of node) findElementsByType(child, targetType, found);
    return found;
  }
  if (React.isValidElement(node)) {
    if (node.type === targetType) {
      found.push(node);
    }
    const props = node.props as { children?: React.ReactNode };
    if (props?.children) {
      findElementsByType(props.children, targetType, found);
    }
  }
  return found;
}

describe('MatchesPage featured match keys', () => {
  it('keys featured BalancedDrawWidget and DeleteMatchButton by nextMatch.id so deleting resets state', async () => {
    const matchId = 'match-today-16';
    const member = {
      id: 'mem-1',
      teamId: 'team-1',
      userId: 'user-1',
      role: 'admin' as const,
      isGuest: false,
      isActive: true,
      displayName: 'Admin',
      nickname: 'Admin',
      position: 'MEI' as const,
      avatar: DEFAULT_AVATAR_CONFIG,
      joinedAt: '2026-12-01T00:00:00Z',
      leftAt: null,
    };
    const profile = {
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
      xpForNextLevel: 200,
      league: {
        id: 'varzea' as const,
        label: 'Várzea',
        rarity: 'common' as const,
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

    loadTeamContextMock.mockResolvedValue({
      userId: 'user-1',
      team: {
        id: 'team-1',
        name: 'FutNaldos',
        crest_config: DEFAULT_CREST_CONFIG,
        schedule_label: 'Toda Quarta · 20:00',
        invite_code: 'FUT-1234',
        bagre_voting_enabled: true,
        created_by: 'user-1',
        created_at: '2026-12-01T00:00:00Z',
      },
      userTeams: [],
      myMember: profile,
      profiles: [profile],
      matches: [
        {
          id: matchId,
          team_id: 'team-1',
          mode: 'racha' as const,
          status: 'scheduled' as const,
          played_at: new Date(Date.now() + 3600_000).toISOString(),
          location: 'Arena',
          team_a_name: 'Coletes',
          team_b_name: 'Sem Colete',
          score_a: 0,
          score_b: 0,
          voting_status: 'closed' as const,
          created_by: 'user-1',
          created_at: '2026-12-01T00:00:00Z',
        },
      ],
      attendance: [],
      stats: [],
      voteTallies: [],
      myVotes: [],
    });

    const tree = await MatchesPage({ params: Promise.resolve({ teamId: 'team-1' }) });

    const drawWidgets = findElementsByType(tree, BalancedDrawWidget);
    const deleteButtons = findElementsByType(tree, DeleteMatchButton);

    expect(drawWidgets).toHaveLength(1);
    expect(drawWidgets[0].key).toBe(matchId);
    expect(deleteButtons).toHaveLength(1);
    expect(deleteButtons[0].key).toBe(matchId);
  });
});
