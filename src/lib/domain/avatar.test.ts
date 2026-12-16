import { describe, expect, it } from 'vitest';
import {
  getAvatarGeometry,
  normalizeAvatarConfig,
  resolveHairColorSelection,
  VALID_AVATAR_ACCESSORIES,
} from './avatar';
import { DEFAULT_AVATAR_CONFIG } from '@/types/database';

describe('avatar domain helpers', () => {
  it('normalizes null and legacy JSONB configs with backwards-compatible defaults', () => {
    expect(normalizeAvatarConfig(null)).toEqual(DEFAULT_AVATAR_CONFIG);
    expect(normalizeAvatarConfig(undefined)).toEqual(DEFAULT_AVATAR_CONFIG);

    const legacy = normalizeAvatarConfig({
      bg: '#000000',
      skin: '#FFFFFF',
      hair: '#111111',
      shirt: '#222222',
      accessory: 'crown',
    });

    expect(legacy).toEqual({
      bg: '#000000',
      skin: '#FFFFFF',
      hair: '#111111',
      hairStyle: 'classic',
      headSize: 'normal',
      beard: false,
      shirt: '#222222',
      accessory: 'crown',
    });
  });

  it('falls back safely when runtime config has unknown enum values', () => {
    const sanitized = normalizeAvatarConfig({
      bg: '#1CB0F6',
      skin: '#F2C19B',
      hair: '#1E293B',
      shirt: '#58CC02',
      accessory: 'laser' as never,
      hairStyle: 'mohawk' as never,
      headSize: 'giant' as never,
    });

    expect(sanitized.accessory).toBe('none');
    expect(sanitized.hairStyle).toBe('classic');
    expect(sanitized.headSize).toBe('normal');
    expect(VALID_AVATAR_ACCESSORIES).toHaveLength(10);
  });

  it('sizes Chefenaldo head ~30-35% larger while keeping frame clearance for tall accessories', () => {
    const normal = getAvatarGeometry('normal');
    const chefenaldo = getAvatarGeometry('chefenaldo');

    const widthRatio = chefenaldo.rx / normal.rx;
    expect(widthRatio).toBeGreaterThanOrEqual(1.28);
    expect(widthRatio).toBeLessThanOrEqual(1.42);
    expect(chefenaldo.headTopY).toBeGreaterThanOrEqual(13);
    expect(chefenaldo.headLeftX).toBeGreaterThanOrEqual(8);
    expect(chefenaldo.headRightX).toBeLessThanOrEqual(56);
    expect(chefenaldo.headBottomY).toBeLessThanOrEqual(52);
  });

  it('switches bald back to classic on hair color pick unless beard is enabled', () => {
    const baldNoBeard = normalizeAvatarConfig({
      hairStyle: 'bald',
      beard: false,
      hair: '#1E293B',
    });
    const nextNoBeard = resolveHairColorSelection(baldNoBeard, '#D97706');
    expect(nextNoBeard.hair).toBe('#D97706');
    expect(nextNoBeard.hairStyle).toBe('classic');

    const baldWithBeard = normalizeAvatarConfig({
      hairStyle: 'bald',
      beard: true,
      hair: '#1E293B',
    });
    const nextWithBeard = resolveHairColorSelection(baldWithBeard, '#D97706');
    expect(nextWithBeard.hair).toBe('#D97706');
    expect(nextWithBeard.hairStyle).toBe('bald');
  });
});
