'use client';

import {
  normalizeAvatarConfig,
  resolveHairColorSelection,
} from '@/lib/domain/avatar';
import type { AvatarAccessory, AvatarConfig } from '@/types/database';
import { AvatarSVG } from './AvatarSVG';

const BG_COLORS = ['#1CB0F6', '#58CC02', '#FFC800', '#A855F7', '#FF9600', '#FF4B4B'];
const SKIN_TONES = ['#F5CBA7', '#F2C19B', '#E0AC69', '#C68642', '#8D5524'];
const HAIR_COLORS = ['#1E293B', '#78350F', '#D97706', '#64748B', '#0F172A'];
const SHIRT_COLORS = ['#58CC02', '#1CB0F6', '#FFC800', '#A855F7', '#FF4B4B', '#1E293B'];

const HEAD_SIZES: Array<{ id: NonNullable<AvatarConfig['headSize']>; label: string }> = [
  { id: 'normal', label: 'Normal' },
  { id: 'chefenaldo', label: '🗿 Chefenaldo' },
];

const ACCESSORIES: Array<{ id: AvatarAccessory; label: string }> = [
  { id: 'none', label: 'Sem' },
  { id: 'crown', label: '👑 Coroa' },
  { id: 'headband', label: '🔴 Faixa' },
  { id: 'gloves', label: '🧤 Luvas' },
  { id: 'glasses', label: '🕶️ Óculos' },
  { id: 'cangaceiro', label: '🤠 Cangaceiro' },
  { id: 'cap', label: '🧢 Boné' },
  { id: 'bagre_hat', label: '🐟 Bagre' },
  { id: 'halo', label: '😇 Auréola' },
  { id: 'headphones', label: '🎧 Fone' },
];

interface AvatarEditorProps {
  value: AvatarConfig;
  onChange: (next: AvatarConfig) => void;
}

export function AvatarEditor({ value, onChange }: AvatarEditorProps) {
  const normalized = normalizeAvatarConfig(value);

  const renderSwatches = (
    label: string,
    colors: string[],
    field: 'bg' | 'skin' | 'shirt'
  ) => (
    <div>
      <div className="mb-1.5 text-xs font-extrabold uppercase tracking-wide text-[var(--text-secondary)]">
        {label}
      </div>
      <div className="flex flex-wrap gap-2">
        {colors.map((hex) => (
          <button
            key={hex}
            type="button"
            onClick={() => onChange({ ...normalized, [field]: hex })}
            className={`h-9 w-9 rounded-xl border-2 transition-transform sm:h-8 sm:w-8 ${
              normalized[field] === hex
                ? 'scale-110 border-[var(--text-primary)] ring-2 ring-[var(--fn-sky-500)]'
                : 'border-[var(--border-strong)]'
            }`}
            style={{ backgroundColor: hex }}
            aria-label={`${label} ${hex}`}
          />
        ))}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
      <div className="sticky top-3 z-10 flex flex-row items-center gap-3 rounded-2xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)]/95 p-3 shadow-sm backdrop-blur-sm sm:static sm:flex-col sm:p-4 sm:shadow-none">
        <AvatarSVG config={normalized} size={76} className="sm:hidden" />
        <AvatarSVG config={normalized} size={96} className="hidden sm:block" />
        <div className="min-w-0 sm:text-center">
          <div className="font-display text-sm font-bold text-[var(--text-primary)] sm:hidden">
            Prévia ao vivo
          </div>
          <span className="text-xs font-extrabold text-[var(--text-muted)]">
            Seu Personagem
          </span>
        </div>
      </div>

      <div className="min-w-0 flex-1 space-y-3">
        {renderSwatches('Fundo', BG_COLORS, 'bg')}
        {renderSwatches('Pele', SKIN_TONES, 'skin')}

        <div>
          <div className="mb-1.5 text-xs font-extrabold uppercase tracking-wide text-[var(--text-secondary)]">
            Cabeça
          </div>
          <div className="flex flex-wrap gap-2">
            {HEAD_SIZES.map((hs) => (
              <button
                key={hs.id}
                type="button"
                onClick={() => onChange({ ...normalized, headSize: hs.id })}
                className={`fn-chip ${normalized.headSize === hs.id ? 'active' : ''}`}
              >
                {hs.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1.5 text-xs font-extrabold uppercase tracking-wide text-[var(--text-secondary)]">
            {normalized.beard ? 'Cabelo / Cor da Barba' : 'Cabelo'}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...normalized,
                  hairStyle: normalized.hairStyle === 'bald' ? 'classic' : 'bald',
                })
              }
              className={`fn-chip ${normalized.hairStyle === 'bald' ? 'active' : ''}`}
            >
              ✨ Careca
            </button>
            {HAIR_COLORS.map((hex) => {
              const isSelected =
                normalized.hair === hex &&
                (normalized.hairStyle === 'classic' || normalized.beard);
              return (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onChange(resolveHairColorSelection(normalized, hex))}
                  className={`h-9 w-9 rounded-xl border-2 transition-transform sm:h-8 sm:w-8 ${
                    isSelected
                      ? 'scale-110 border-[var(--text-primary)] ring-2 ring-[var(--fn-sky-500)]'
                      : 'border-[var(--border-strong)]'
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Cor de cabelo ${hex}`}
                />
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-1.5 text-xs font-extrabold uppercase tracking-wide text-[var(--text-secondary)]">
            Barba
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onChange({ ...normalized, beard: false })}
              className={`fn-chip ${!normalized.beard ? 'active' : ''}`}
            >
              Sem
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...normalized, beard: true })}
              className={`fn-chip ${normalized.beard ? 'active' : ''}`}
            >
              🧔 Barba
            </button>
          </div>
        </div>

        {renderSwatches('Camisa', SHIRT_COLORS, 'shirt')}

        <div>
          <div className="mb-1.5 text-xs font-extrabold uppercase tracking-wide text-[var(--text-secondary)]">
            Acessório
          </div>
          <div className="flex flex-wrap gap-2">
            {ACCESSORIES.map((acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => onChange({ ...normalized, accessory: acc.id })}
                className={`fn-chip ${normalized.accessory === acc.id ? 'active' : ''}`}
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
