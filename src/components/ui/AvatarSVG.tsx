import { getAvatarGeometry, normalizeAvatarConfig } from '@/lib/domain/avatar';
import type { AvatarConfig } from '@/types/database';

interface AvatarSVGProps {
  config?: Partial<AvatarConfig> | null;
  size?: number;
  className?: string;
}

export function AvatarSVG({ config, size = 56, className = '' }: AvatarSVGProps) {
  const merged = normalizeAvatarConfig(config);
  const g = getAvatarGeometry(merged.headSize);
  const isChefe = merged.headSize === 'chefenaldo';

  const hairSideY = g.cy - 2;
  const hairEdgeL = g.headLeftX + 0.4;
  const hairEdgeR = g.headRightX - 0.4;
  const hairDipY = g.headTopY + g.ry * 0.52;
  const classicHairPath = [
    `M${hairEdgeL} ${hairSideY}`,
    `C${hairEdgeL} ${g.headTopY + 1.5} ${g.cx - g.rx * 0.45} ${g.headTopY - 0.5} ${g.cx} ${g.headTopY - 0.5}`,
    `C${g.cx + g.rx * 0.45} ${g.headTopY - 0.5} ${hairEdgeR} ${g.headTopY + 1.5} ${hairEdgeR} ${hairSideY}`,
    `C${g.cx + g.rx * 0.62} ${hairDipY + 1} ${g.cx + g.rx * 0.25} ${hairDipY} ${g.cx} ${hairDipY}`,
    `C${g.cx - g.rx * 0.25} ${hairDipY} ${g.cx - g.rx * 0.62} ${hairDipY + 1} ${hairEdgeL} ${hairSideY}Z`,
  ].join(' ');

  const beardCheekY = g.cy + g.ry * 0.2;
  const beardL = g.headLeftX + 1.1;
  const beardR = g.headRightX - 1.1;
  const beardPath = [
    `M${beardL} ${beardCheekY}`,
    `Q${g.cx - g.rx * 0.42} ${g.mouthY - 2.6} ${g.cx} ${g.mouthY - 2.2}`,
    `Q${g.cx + g.rx * 0.42} ${g.mouthY - 2.6} ${beardR} ${beardCheekY}`,
    `C${g.headRightX - 1.3} ${g.headBottomY - 0.8} ${g.cx + g.rx * 0.46} ${g.headBottomY + 1.4} ${g.cx} ${g.headBottomY + 1.4}`,
    `C${g.cx - g.rx * 0.46} ${g.headBottomY + 1.4} ${g.headLeftX + 1.3} ${g.headBottomY - 0.8} ${beardL} ${beardCheekY}Z`,
  ].join(' ');

  const eyeRadius = isChefe ? 2.4 : 2.2;
  const leftEyeX = g.cx - g.eyeOffsetX;
  const rightEyeX = g.cx + g.eyeOffsetX;

  const crownHalfW = isChefe ? 11.5 : 10;
  const crownBaseY = g.headTopY + 1.5;
  const crownPeakY = g.headTopY - 6.8;

  const lensW = isChefe ? 10.5 : 9;
  const lensH = isChefe ? 6.6 : 6;
  const lensY = g.eyeY - lensH / 2;

  const headphoneStartY = g.eyeY - 1;
  const headphoneTargetApexY = g.headTopY - 3;
  const headphoneCtrlY = Number(
    ((headphoneTargetApexY - 0.25 * headphoneStartY) / 0.75).toFixed(2)
  );

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={`shrink-0 ${className}`.trim()}
      aria-hidden="true"
    >
      {/* Frame */}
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

      {/* Shirt */}
      <path
        d="M12 60C14 47 22 43 32 43C42 43 50 47 52 60"
        fill={merged.shirt}
        stroke="#1E293B"
        strokeWidth="3"
      />

      {/* Head */}
      <ellipse
        cx={g.cx}
        cy={g.cy}
        rx={g.rx}
        ry={g.ry}
        fill={merged.skin}
        stroke="#1E293B"
        strokeWidth="3"
        data-avatar-head={merged.headSize}
      />

      {/* Hair or Bald Shine */}
      {merged.hairStyle === 'classic' ? (
        <path
          d={classicHairPath}
          fill={merged.hair}
          data-avatar-hair="classic"
        />
      ) : (
        <g data-avatar-bald-shine="true">
          <path
            d={`M${g.cx - g.rx * 0.54} ${g.headTopY + g.ry * 0.36} Q${g.cx - g.rx * 0.34} ${g.headTopY + g.ry * 0.16} ${g.cx - g.rx * 0.1} ${g.headTopY + g.ry * 0.18}`}
            stroke="rgba(255,255,255,0.82)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle
            cx={g.cx - g.rx * 0.6}
            cy={g.headTopY + g.ry * 0.5}
            r="1.3"
            fill="rgba(255,255,255,0.82)"
          />
        </g>
      )}

      {/* Independent Beard */}
      {merged.beard && (
        <path
          d={beardPath}
          fill={merged.hair}
          stroke="#1E293B"
          strokeWidth="1.6"
          strokeLinejoin="round"
          data-avatar-beard="true"
        />
      )}

      {/* Eyes */}
      <circle cx={leftEyeX} cy={g.eyeY} r={eyeRadius} fill="#1E293B" />
      <circle cx={rightEyeX} cy={g.eyeY} r={eyeRadius} fill="#1E293B" />

      {/* Smile */}
      <path
        d={`M${g.cx - g.mouthHalfW} ${g.mouthY}C${g.cx - g.mouthHalfW * 0.45} ${g.mouthY + 3.1} ${g.cx + g.mouthHalfW * 0.45} ${g.mouthY + 3.1} ${g.cx + g.mouthHalfW} ${g.mouthY}`}
        stroke={merged.beard ? '#FFF8EB' : '#1E293B'}
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Accessories */}
      {merged.accessory === 'crown' && (
        <g data-avatar-accessory="crown">
          <path
            d={`M${g.cx - crownHalfW} ${crownBaseY}L${g.cx - crownHalfW * 0.6} ${crownPeakY}L${g.cx} ${crownBaseY - 3.2}L${g.cx + crownHalfW * 0.6} ${crownPeakY}L${g.cx + crownHalfW} ${crownBaseY}Z`}
            fill="#FFC800"
            stroke="#7A4F00"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </g>
      )}

      {merged.accessory === 'headband' && (
        <g data-avatar-accessory="headband">
          <rect
            x={g.headLeftX + 1.2}
            y={g.headTopY + g.ry * 0.36}
            width={g.rx * 2 - 2.4}
            height="5"
            rx="2.5"
            fill="#FF4B4B"
            stroke="#1E293B"
            strokeWidth="1.4"
          />
        </g>
      )}

      {merged.accessory === 'gloves' && (
        <g data-avatar-accessory="gloves">
          <circle cx="13.5" cy="49" r="6" fill="#FFC800" stroke="#7A4F00" strokeWidth="2" />
          <circle cx="50.5" cy="49" r="6" fill="#FFC800" stroke="#7A4F00" strokeWidth="2" />
        </g>
      )}

      {merged.accessory === 'glasses' && (
        <g data-avatar-accessory="glasses">
          <rect
            x={leftEyeX - lensW / 2}
            y={lensY}
            width={lensW}
            height={lensH}
            rx="2"
            fill="#1E293B"
          />
          <rect
            x={rightEyeX - lensW / 2}
            y={lensY}
            width={lensW}
            height={lensH}
            rx="2"
            fill="#1E293B"
          />
          <path
            d={`M${leftEyeX + lensW / 2} ${g.eyeY}H${rightEyeX - lensW / 2}`}
            stroke="#1E293B"
            strokeWidth="2"
          />
        </g>
      )}

      {merged.accessory === 'cangaceiro' && (
        <g data-avatar-accessory="cangaceiro">
          {/* Crown of leather hat */}
          <path
            d={`M${g.cx - g.rx * 0.72} ${g.headTopY + 3.5}C${g.cx - g.rx * 0.65} ${g.headTopY - 5.5} ${g.cx + g.rx * 0.65} ${g.headTopY - 5.5} ${g.cx + g.rx * 0.72} ${g.headTopY + 3.5}Z`}
            fill="#92400E"
            stroke="#1E293B"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Iconic upturned front leather brim */}
          <path
            d={`M${g.headLeftX - 3.5} ${g.headTopY + 4.5}Q${g.cx} ${g.headTopY - 7.5} ${g.headRightX + 3.5} ${g.headTopY + 4.5}Q${g.cx} ${g.headTopY + 7} ${g.headLeftX - 3.5} ${g.headTopY + 4.5}Z`}
            fill="#B45309"
            stroke="#1E293B"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Golden studs */}
          <circle cx={g.cx} cy={g.headTopY + 1.5} r="1.7" fill="#FFC800" />
          <circle cx={g.cx - 6.5} cy={g.headTopY + 2.8} r="1.3" fill="#FFC800" />
          <circle cx={g.cx + 6.5} cy={g.headTopY + 2.8} r="1.3" fill="#FFC800" />
        </g>
      )}

      {merged.accessory === 'cap' && (
        <g data-avatar-accessory="cap">
          <path
            d={`M${g.headLeftX + 0.5} ${g.headTopY + g.ry * 0.45}C${g.headLeftX + 1} ${g.headTopY - 4.5} ${g.headRightX - 1} ${g.headTopY - 4.5} ${g.headRightX - 0.5} ${g.headTopY + g.ry * 0.45}Z`}
            fill="#1CB0F6"
            stroke="#1E293B"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d={`M${g.cx - 2} ${g.headTopY + g.ry * 0.42}L${Math.min(58, g.headRightX + 6.5)} ${g.headTopY + g.ry * 0.52}C${Math.min(57, g.headRightX + 5.5)} ${g.headTopY + g.ry * 0.7} ${g.cx + 2} ${g.headTopY + g.ry * 0.64} ${g.cx - 2} ${g.headTopY + g.ry * 0.42}Z`}
            fill="#1489C4"
            stroke="#1E293B"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx={g.cx} cy={g.headTopY - 2.6} r="1.7" fill="#FFC800" stroke="#1E293B" strokeWidth="1.2" />
        </g>
      )}

      {merged.accessory === 'bagre_hat' && (
        <g data-avatar-accessory="bagre_hat">
          {/* Tail fin */}
          <path
            d={`M${g.cx - 10} ${g.headTopY - 0.5}L${g.cx - 16} ${g.headTopY - 4.5}L${g.cx - 14.5} ${g.headTopY + 2.5}Z`}
            fill="#0284C7"
            stroke="#1E293B"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Catfish body */}
          <ellipse
            cx={g.cx + 1}
            cy={g.headTopY - 1}
            rx="11.5"
            ry="5"
            fill="#38BDF8"
            stroke="#1E293B"
            strokeWidth="2"
          />
          {/* Dorsal fin */}
          <path
            d={`M${g.cx - 3} ${g.headTopY - 5.5}L${g.cx + 2} ${g.headTopY - 8.2}L${g.cx + 4.5} ${g.headTopY - 5.2}`}
            fill="#0284C7"
            stroke="#1E293B"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Eye */}
          <circle cx={g.cx + 7.5} cy={g.headTopY - 2} r="1.9" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.1" />
          <circle cx={g.cx + 8} cy={g.headTopY - 2} r="0.9" fill="#1E293B" />
          {/* Whiskers */}
          <path
            d={`M${g.cx + 11.5} ${g.headTopY - 0.5}Q${g.cx + 15.5} ${g.headTopY - 2} ${g.cx + 16.5} ${g.headTopY + 1}`}
            stroke="#1E293B"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d={`M${g.cx + 11.5} ${g.headTopY + 1}Q${g.cx + 15} ${g.headTopY + 1.8} ${g.cx + 15.5} ${g.headTopY + 3.8}`}
            stroke="#1E293B"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>
      )}

      {merged.accessory === 'halo' && (
        <g data-avatar-accessory="halo">
          <ellipse
            cx={g.cx}
            cy={g.headTopY - 4.4}
            rx={Math.min(13.5, g.rx * 0.78)}
            ry="2.8"
            stroke="#FFC800"
            strokeWidth="3.2"
          />
          <ellipse
            cx={g.cx}
            cy={g.headTopY - 4.4}
            rx={Math.min(13.5, g.rx * 0.78)}
            ry="2.8"
            stroke="#FFF7CC"
            strokeWidth="1"
          />
        </g>
      )}

      {merged.accessory === 'headphones' && (
        <g data-avatar-accessory="headphones">
          <path
            d={`M${g.headLeftX - 1.5} ${headphoneStartY}C${g.headLeftX - 2} ${headphoneCtrlY} ${g.headRightX + 2} ${headphoneCtrlY} ${g.headRightX + 1.5} ${headphoneStartY}`}
            stroke="#334155"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <rect
            x={Math.max(4.5, g.headLeftX - 4.5)}
            y={g.eyeY - 5}
            width="5.2"
            height="10.5"
            rx="2.6"
            fill="#A855F7"
            stroke="#1E293B"
            strokeWidth="2"
          />
          <rect
            x={Math.min(54.3, g.headRightX - 0.7)}
            y={g.eyeY - 5}
            width="5.2"
            height="10.5"
            rx="2.6"
            fill="#A855F7"
            stroke="#1E293B"
            strokeWidth="2"
          />
        </g>
      )}
    </svg>
  );
}
