import {
  DEFAULT_AVATAR_CONFIG,
  type AvatarAccessory,
  type AvatarConfig,
  type AvatarHairStyle,
  type AvatarHeadSize,
} from '@/types/database';

export const VALID_AVATAR_ACCESSORIES: readonly AvatarAccessory[] = [
  'none',
  'crown',
  'headband',
  'gloves',
  'glasses',
  'cangaceiro',
  'cap',
  'bagre_hat',
  'halo',
  'headphones',
] as const;

const VALID_HAIR_STYLES: readonly AvatarHairStyle[] = ['classic', 'bald'] as const;
const VALID_HEAD_SIZES: readonly AvatarHeadSize[] = ['normal', 'chefenaldo'] as const;

export interface AvatarGeometry {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  eyeOffsetX: number;
  eyeY: number;
  mouthY: number;
  mouthHalfW: number;
  headTopY: number;
  headBottomY: number;
  headLeftX: number;
  headRightX: number;
}

export function normalizeAvatarConfig(
  config?: Partial<AvatarConfig> | null
): Required<AvatarConfig> {
  const raw = config ?? {};

  const hairStyle: AvatarHairStyle =
    raw.hairStyle && VALID_HAIR_STYLES.includes(raw.hairStyle)
      ? raw.hairStyle
      : DEFAULT_AVATAR_CONFIG.hairStyle;

  const headSize: AvatarHeadSize =
    raw.headSize && VALID_HEAD_SIZES.includes(raw.headSize)
      ? raw.headSize
      : DEFAULT_AVATAR_CONFIG.headSize;

  const accessory: AvatarAccessory =
    raw.accessory && VALID_AVATAR_ACCESSORIES.includes(raw.accessory)
      ? raw.accessory
      : DEFAULT_AVATAR_CONFIG.accessory;

  return {
    bg: typeof raw.bg === 'string' && raw.bg.length > 0 ? raw.bg : DEFAULT_AVATAR_CONFIG.bg,
    skin:
      typeof raw.skin === 'string' && raw.skin.length > 0
        ? raw.skin
        : DEFAULT_AVATAR_CONFIG.skin,
    hair:
      typeof raw.hair === 'string' && raw.hair.length > 0
        ? raw.hair
        : DEFAULT_AVATAR_CONFIG.hair,
    hairStyle,
    headSize,
    beard: Boolean(raw.beard),
    shirt:
      typeof raw.shirt === 'string' && raw.shirt.length > 0
        ? raw.shirt
        : DEFAULT_AVATAR_CONFIG.shirt,
    accessory,
  };
}

export function getAvatarGeometry(headSize: AvatarHeadSize): AvatarGeometry {
  const base =
    headSize === 'chefenaldo'
      ? {
          cx: 32,
          cy: 31,
          rx: 18.2,
          ry: 17.4,
          eyeOffsetX: 6.2,
          eyeY: 32.5,
          mouthY: 39.5,
          mouthHalfW: 5.8,
        }
      : {
          cx: 32,
          cy: 30,
          rx: 13.5,
          ry: 13.5,
          eyeOffsetX: 4.8,
          eyeY: 31,
          mouthY: 36.5,
          mouthHalfW: 4.8,
        };

  return {
    ...base,
    headTopY: Number((base.cy - base.ry).toFixed(2)),
    headBottomY: Number((base.cy + base.ry).toFixed(2)),
    headLeftX: Number((base.cx - base.rx).toFixed(2)),
    headRightX: Number((base.cx + base.rx).toFixed(2)),
  };
}

export function resolveHairColorSelection(
  current: Required<AvatarConfig>,
  nextColor: string
): Required<AvatarConfig> {
  if (current.hairStyle === 'bald' && !current.beard) {
    return {
      ...current,
      hair: nextColor,
      hairStyle: 'classic',
    };
  }
  return {
    ...current,
    hair: nextColor,
  };
}
