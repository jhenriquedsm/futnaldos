import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buildPreviewData } from '@/lib/dev/preview-fixtures';
import { H2HCompare } from './H2HCompare';

describe('H2HCompare responsive layout', () => {
  it('uses minmax(0,1fr) comparison grid and wrapping fregues badge to prevent mobile overflow', () => {
    const { profiles, matches, stats, myMember } = buildPreviewData();
    const html = renderToStaticMarkup(
      <H2HCompare
        profiles={profiles}
        matches={matches}
        stats={stats}
        defaultMemberAId={myMember.member.id}
      />
    );

    expect(html).toContain('grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]');
    expect(html).toContain('fn-badge-wrap');
  });
});
