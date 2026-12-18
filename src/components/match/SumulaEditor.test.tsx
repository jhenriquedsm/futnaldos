import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_AVATAR_CONFIG, type MatchRow } from '@/types/database';
import type { ComputedMemberProfile } from '@/lib/domain/compute-team-state';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock('@/components/ui/ToastProvider', () => ({
  useToast: () => ({ toast: vi.fn() }),
}));

import { SumulaEditor } from './SumulaEditor';

function makeProfile(
  id: string,
  nickname: string,
  position: ComputedMemberProfile['member']['position'],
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
      displayName: nickname,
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
    attributes: { FIN: 50, PAS: 50, DEF: 50 },
    overall: 50,
    achievements: [],
  };
}

function makeMatch(overrides: Partial<MatchRow> = {}): MatchRow {
  return {
    id: 'match-1',
    team_id: 'team-1',
    mode: 'racha',
    status: 'completed',
    played_at: '2026-12-17T23:00:00Z',
    location: 'Arena',
    team_a_name: 'Time Coletes',
    team_b_name: 'Sem Colete',
    score_a: 2,
    score_b: 1,
    voting_status: 'open',
    created_by: 'u-1',
    created_at: '2026-12-17T12:00:00Z',
    ...overrides,
  };
}

describe('SumulaEditor UI', () => {
  const pA = makeProfile('m-a', 'João', 'ATA');
  const pB = makeProfile('m-b', 'Pedrinho', 'GOL', true);
  const pAvail = makeProfile('m-c', 'Carlos', 'MEI');

  const existingStats = [
    {
      id: 's1',
      match_id: 'match-1',
      member_id: 'm-a',
      side: 'A' as const,
      goals: 2,
      assists: 0,
      own_goals: 0,
      saves: 0,
      clean_sheet: false,
    },
    {
      id: 's2',
      match_id: 'match-1',
      member_id: 'm-b',
      side: 'B' as const,
      goals: 1,
      assists: 0,
      own_goals: 0,
      saves: 3,
      clean_sheet: false,
    },
  ];

  it('renders two draggable columns (A and B), quick guest form, and +A/+B buttons in racha mode for managers', () => {
    const html = renderToStaticMarkup(
      <SumulaEditor
        teamId="team-1"
        match={makeMatch({ mode: 'racha' })}
        profiles={[pA, pB, pAvail]}
        attendance={[]}
        existingStats={existingStats}
        isManager
      />
    );

    expect(html).toContain('data-sumula-column="A"');
    expect(html).toContain('data-sumula-column="B"');
    expect(html).toContain('draggable="true"');
    expect(html).toContain('→ Time B');
    expect(html).toContain('← Time A');
    expect(html).toContain('Lançar Jogador Avulso na Súmula');
    expect(html).toContain('+ Lançar no Time A');
    expect(html).toContain('+ A');
    expect(html).toContain('+ B');
    expect(html).toContain('⚡ Avulso');
  });

  it('renders single-list layout without A/B columns in adversario mode', () => {
    const html = renderToStaticMarkup(
      <SumulaEditor
        teamId="team-1"
        match={makeMatch({ mode: 'adversario', team_a_name: 'FutNaldos', team_b_name: 'Rivais' })}
        profiles={[pA, pAvail]}
        attendance={[]}
        existingStats={[existingStats[0]]}
        isManager
      />
    );

    expect(html).not.toContain('data-sumula-column="A"');
    expect(html).not.toContain('data-sumula-column="B"');
    expect(html).toContain('+ Lançar Avulso');
    expect(html).toContain('+ Adicionar');
  });

  it('hides guest form, drag handles, and edit controls for non-managers', () => {
    const html = renderToStaticMarkup(
      <SumulaEditor
        teamId="team-1"
        match={makeMatch({ mode: 'racha' })}
        profiles={[pA, pB, pAvail]}
        attendance={[]}
        existingStats={existingStats}
        isManager={false}
      />
    );

    expect(html).toContain('data-sumula-column="A"');
    expect(html).toContain('data-sumula-column="B"');
    expect(html).not.toContain('draggable="true"');
    expect(html).not.toContain('Lançar Jogador Avulso na Súmula');
    expect(html).not.toContain('Adicionar Membros do Time');
  });

  it('gives the guest side toggle a full mobile row (col-span-2) so Time A/B buttons never clip at 360px', () => {
    const html = renderToStaticMarkup(
      <SumulaEditor
        teamId="team-1"
        match={makeMatch({ mode: 'racha' })}
        profiles={[pA, pB, pAvail]}
        attendance={[]}
        existingStats={existingStats}
        isManager
      />
    );

    expect(html).toContain('col-span-2 grid grid-cols-2 rounded-xl');
  });
});
