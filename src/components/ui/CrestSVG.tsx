import type { CrestConfig } from '@/types/database';
import { DEFAULT_CREST_CONFIG } from '@/types/database';

interface CrestSVGProps {
  config?: Partial<CrestConfig> | null;
  size?: number;
  className?: string;
}

export function CrestSVG({ config, size = 48, className = '' }: CrestSVGProps) {
  const merged: CrestConfig = { ...DEFAULT_CREST_CONFIG, ...(config ?? {}) };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M28 4L48 12V27C48 39.5 39.5 48.2 28 52C16.5 48.2 8 39.5 8 27V12L28 4Z"
        fill={merged.primary}
        stroke="#1E293B"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M28 8L44 14.5V27C44 37 37 44 28 47.5V8Z"
        fill={merged.accent}
        opacity="0.35"
      />
      <text x="28" y="34" textAnchor="middle" fontSize="20">
        {merged.icon}
      </text>
    </svg>
  );
}
