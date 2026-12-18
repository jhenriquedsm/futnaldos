import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DivisionLadder } from './DivisionLadder';

describe('DivisionLadder responsive grid', () => {
  it('spans the 5th league across 2 columns on mobile so no orphan card remains', () => {
    const html = renderToStaticMarkup(<DivisionLadder totalXp={200} />);
    expect(html).toContain('col-span-2 sm:col-span-1');
    expect(html).toContain('Lenda');
  });
});
