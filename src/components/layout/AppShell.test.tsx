import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_CREST_CONFIG, type Team } from '@/types/database';

vi.mock('next/navigation', () => ({
  usePathname: () => '/t/team-1',
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock('@/components/ui/ThemeProvider', () => ({
  useTheme: () => ({ theme: 'dark', toggleTheme: vi.fn() }),
}));

import { AppShell } from './AppShell';

const TEAM: Team = {
  id: 'team-1',
  name: 'FutNaldos de Quarta-Feira FC',
  crest_config: DEFAULT_CREST_CONFIG,
  schedule_label: 'Toda Quarta · 20:00',
  invite_code: 'FUT-CAS6',
  bagre_voting_enabled: true,
  created_by: 'u-1',
  created_at: '2026-12-01T00:00:00Z',
};

describe('AppShell responsive layout', () => {
  it('centers desktop main via lg:pl-68 wrapper and renders 5-col manager bottom nav with FAB', () => {
    const html = renderToStaticMarkup(
      <AppShell
        currentTeam={TEAM}
        userTeams={[TEAM]}
        myRole="admin"
        myLevel={3}
        myStreak={2}
        myXpIntoLevel={120}
        myXpForNextLevel={300}
      >
        <div>Conteúdo</div>
      </AppShell>
    );

    expect(html).toContain('lg:pl-68');
    expect(html).not.toContain('lg:ml-68');
    expect(html).toContain('grid-cols-5');
    expect(html).toContain('Novo Jogo ou Súmula');
    expect(html).toContain('env(safe-area-inset-bottom)');
  });

  it('renders clean 4-col bottom nav without redundant FAB for regular players', () => {
    const html = renderToStaticMarkup(
      <AppShell
        currentTeam={TEAM}
        userTeams={[TEAM]}
        myRole="player"
        myLevel={2}
        myStreak={1}
        myXpIntoLevel={50}
        myXpForNextLevel={200}
      >
        <div>Conteúdo</div>
      </AppShell>
    );

    expect(html).toContain('grid-cols-4');
    expect(html).not.toContain('grid-cols-5');
    expect(html).not.toContain('Ver Jogos');
  });

  it('uses >= 16px (text-base sm:text-sm) on mobile team switcher select to prevent iOS Safari zoom', () => {
    const html = renderToStaticMarkup(
      <AppShell
        currentTeam={TEAM}
        userTeams={[TEAM]}
        myRole="admin"
        myLevel={3}
        myStreak={2}
        myXpIntoLevel={120}
        myXpForNextLevel={300}
      >
        <div>Conteúdo</div>
      </AppShell>
    );

    const mobileHeader = html.slice(html.indexOf('<header'), html.indexOf('</header>'));
    expect(mobileHeader).toContain('text-base sm:text-sm');
  });
});
