import type { AvatarConfig } from '@/types/database';
import { DEFAULT_AVATAR_CONFIG } from '@/types/database';

interface AvatarSVGProps {
  config?: Partial<AvatarConfig> | null;
  size?: number;
  className?: string;
}

export function AvatarSVG({ config, size = 56, className = '' }: AvatarSVGProps) {
  const merged: AvatarConfig = { ...DEFAULT_AVATAR_CONFIG, ...(config ?? {}) };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="18"
        fill={merged.bg}
        stroke="#1E293B"
        strokeWidth="3"
      />
      <path
        d="M12 60C14 47 22 43 32 43C42 43 50 47 52 60"
        fill={merged.shirt}
        stroke="#1E293B"
        strokeWidth="3"
      />
      <circle
        cx="32"
        cy="29"
        r="14"
        fill={merged.skin}
        stroke="#1E293B"
        strokeWidth="3"
      />
      <path
        d="M18 27C18 17 25 13 32 13C40 13 46 17 46 27C42 22 36 20 32 20C27 20 22 22 18 27Z"
        fill={merged.hair}
      />
      <circle cx="27" cy="30" r="2.2" fill="#1E293B" />
      <circle cx="37" cy="30" r="2.2" fill="#1E293B" />
      <path
        d="M27 36C29.5 39 34.5 39 37 36"
        stroke="#1E293B"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {merged.accessory === 'crown' && (
        <path
          d="M22 14L26 6L32 11L38 6L42 14Z"
          fill="#FFC800"
          stroke="#7A4F00"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}
      {merged.accessory === 'headband' && (
        <rect x="19" y="21" width="26" height="5" rx="2.5" fill="#FF4B4B" />
      )}
      {merged.accessory === 'gloves' && (
        <>
          <circle cx="14" cy="48" r="6" fill="#FFC800" stroke="#7A4F00" strokeWidth="2" />
          <circle cx="50" cy="48" r="6" fill="#FFC800" stroke="#7A4F00" strokeWidth="2" />
        </>
      )}
      {merged.accessory === 'glasses' && (
        <>
          <rect x="21" y="27" width="9" height="6" rx="2" fill="#1E293B" />
          <rect x="34" y="27" width="9" height="6" rx="2" fill="#1E293B" />
          <path d="M30 30H34" stroke="#1E293B" strokeWidth="2" />
        </>
      )}
    </svg>
  );
}
