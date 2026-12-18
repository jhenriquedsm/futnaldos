import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getAvatarGeometry, VALID_AVATAR_ACCESSORIES } from '@/lib/domain/avatar';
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

  it('arches headphones headband strictly above headTopY and inside the frame in normal and chefenaldo modes', () => {
    for (const headSize of ['normal', 'chefenaldo'] as const) {
      const g = getAvatarGeometry(headSize);
      const html = renderToStaticMarkup(
        <AvatarSVG config={{ headSize, accessory: 'headphones' }} />
      );

      const match = html.match(
        /data-avatar-accessory="headphones"><path d="M([\d.-]+) ([\d.-]+)C([\d.-]+) ([\d.-]+) ([\d.-]+) ([\d.-]+) ([\d.-]+) ([\d.-]+)"/
      );
      expect(match).not.toBeNull();
      const y0 = Number(match![2]);
      const cy1 = Number(match![4]);
      const cy2 = Number(match![6]);
      const y3 = Number(match![8]);
      const apexY = 0.125 * y0 + 0.375 * cy1 + 0.375 * cy2 + 0.125 * y3;

      expect(apexY).toBeLessThanOrEqual(g.headTopY - 2.5);
      expect(apexY).toBeGreaterThanOrEqual(6);
    }
  });

  it('applies shrink-0 so flex rows never squash the avatar beside long nicknames', () => {
    const html = renderToStaticMarkup(<AvatarSVG size={34} />);
    expect(html).toContain('shrink-0');
  });
});
