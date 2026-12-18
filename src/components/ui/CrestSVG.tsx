import type { CrestConfig } from '@/types/database';
import { DEFAULT_CREST_CONFIG } from '@/types/database';

interface CrestSVGProps {
  config?: Partial<CrestConfig> | null;
  size?: number;
  className?: string;
}

export function CrestSVG({ config, size = 48, className = '' }: CrestSVGProps) {
  const merged: CrestConfig = { ...DEFAULT_CREST_CONFIG, ...(config ?? {}) };
  const iconFontSize = Math.max(12, Math.round(size * 0.42));

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center select-none ${className}`}
      style={{ width: `${size}px`, height: `${size}px` }}
      aria-hidden="true"
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 56 56"
        fill="none"
        className="absolute inset-0 h-full w-full"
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
      </svg>
      <span
        className="pointer-events-none relative z-10 leading-none"
        style={{ fontSize: `${iconFontSize}px` }}
      >
        {merged.icon}
      </span>
    </span>
  );
}
