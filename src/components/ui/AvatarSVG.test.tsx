import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { VALID_AVATAR_ACCESSORIES } from '@/lib/domain/avatar';
import { AvatarSVG } from './AvatarSVG';

describe('AvatarSVG', () => {
  it('renders legacy config with normal head and classic hair, without bald shine or beard', () => {
    const html = renderToStaticMarkup(
      <AvatarSVG
        config={{
          bg: '#1CB0F6',
          skin: '#F2C19B',
          hair: '#1E293B',
          shirt: '#58CC02',
          accessory: 'none',
        }}
      />
    );

    expect(html).toContain('data-avatar-head="normal"');
    expect(html).toContain('data-avatar-hair="classic"');
    expect(html).not.toContain('data-avatar-bald-shine');
    expect(html).not.toContain('data-avatar-beard');
  });

  it('renders bald specular shine and omits classic hair when hairStyle is bald', () => {
    const html = renderToStaticMarkup(
      <AvatarSVG config={{ hairStyle: 'bald', hair: '#78350F' }} />
    );

    expect(html).toContain('data-avatar-bald-shine="true"');
    expect(html).not.toContain('data-avatar-hair=');
  });

  it('renders larger Chefenaldo head ellipse than normal head', () => {
    const normalHtml = renderToStaticMarkup(
      <AvatarSVG config={{ headSize: 'normal' }} />
    );
    const chefeHtml = renderToStaticMarkup(
      <AvatarSVG config={{ headSize: 'chefenaldo' }} />
    );

    expect(chefeHtml).toContain('data-avatar-head="chefenaldo"');
    const normalRx = Number(normalHtml.match(/rx="([\d.]+)"[^>]*data-avatar-head="normal"|data-avatar-head="normal"[^>]*rx="([\d.]+)"/)?.slice(1).find(Boolean));
    const chefeRx = Number(chefeHtml.match(/rx="([\d.]+)"[^>]*data-avatar-head="chefenaldo"|data-avatar-head="chefenaldo"[^>]*rx="([\d.]+)"/)?.slice(1).find(Boolean));

    expect(chefeRx).toBeGreaterThan(normalRx * 1.25);
  });

  it('combines bald + Chefenaldo + beard (using hair color) + cangaceiro accessory', () => {
    const html = renderToStaticMarkup(
      <AvatarSVG
        config={{
          hair: '#78350F',
          hairStyle: 'bald',
          headSize: 'chefenaldo',
          beard: true,
          accessory: 'cangaceiro',
        }}
      />
    );

    expect(html).toContain('data-avatar-head="chefenaldo"');
    expect(html).toContain('data-avatar-bald-shine="true"');
    expect(html).toContain('data-avatar-beard="true"');
    expect(html).toContain('fill="#78350F"');
    expect(html).toContain('data-avatar-accessory="cangaceiro"');
  });

  it('renders every accessory cleanly in both normal and chefenaldo modes', () => {
    for (const headSize of ['normal', 'chefenaldo'] as const) {
      for (const accessory of VALID_AVATAR_ACCESSORIES) {
        const html = renderToStaticMarkup(
          <AvatarSVG config={{ headSize, accessory }} />
        );

        if (accessory === 'none') {
          expect(html).not.toContain('data-avatar-accessory=');
        } else {
          expect(html).toContain(`data-avatar-accessory="${accessory}"`);
        }
      }
    }
  });
});
