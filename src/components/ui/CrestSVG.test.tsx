import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CrestSVG } from './CrestSVG';

describe('CrestSVG', () => {
  it('renders the shield SVG and an overlaid HTML icon span instead of SVG text for reliable mobile emoji rendering', () => {
    const html = renderToStaticMarkup(
      <CrestSVG config={{ primary: '#58CC02', accent: '#FFC800', icon: '⚽' }} size={40} />
    );

    expect(html).toContain('<svg');
    expect(html).not.toContain('<text');
    expect(html).toContain('<span');
    expect(html).toContain('⚽');
    expect(html).toContain('width:40px');
    expect(html).toContain('height:40px');
  });
});
