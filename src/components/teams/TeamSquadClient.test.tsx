import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { buildPreviewData } from '@/lib/dev/preview-fixtures';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock('@/components/ui/ToastProvider', () => ({
  useToast: () => ({ toast: vi.fn() }),
}));

import { TeamSquadClient } from './TeamSquadClient';

describe('TeamSquadClient mobile select sizing', () => {
  it('uses text-base sm:text-xs on admin member role selects to avoid iOS Safari auto-zoom', () => {
    const { team, myMember, profiles, matches, stats } = buildPreviewData();
    const html = renderToStaticMarkup(
      <TeamSquadClient
        team={team}
        myMember={myMember}
        profiles={profiles}
        matches={matches}
        stats={stats}
      />
    );

    expect(html).toContain('aria-label="Papel de Chefenaldo"');
    expect(html).toContain('text-base font-extrabold sm:text-xs');
  });
});
