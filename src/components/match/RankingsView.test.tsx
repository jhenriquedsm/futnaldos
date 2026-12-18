import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buildPreviewData } from '@/lib/dev/preview-fixtures';
import { RankingsView } from './RankingsView';

describe('RankingsView responsive layout', () => {
  it('renders scrollable mobile tabs, mobile card list (sm:hidden), and desktop table (hidden sm:block)', () => {
    const { profiles } = buildPreviewData();
    const html = renderToStaticMarkup(<RankingsView profiles={profiles} />);

    expect(html).toContain('fn-scroll-x');
    expect(html).toContain('sm:hidden');
    expect(html).toContain('hidden sm:block');
  });
});
