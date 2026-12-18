import { AvatarSVG } from '@/components/ui/AvatarSVG';
import type { ComputedMemberProfile } from '@/lib/domain/compute-team-state';

const RARITY_CLASS: Record<ComputedMemberProfile['league']['rarity'], string> = {
  common: 'rarity-common',
  rare: 'rarity-rare',
  epic: 'rarity-epic',
  legend: 'rarity-legend',
};

interface PlayerCardProps {
  profile: ComputedMemberProfile;
  teamName: string;
  compact?: boolean;
}

export function PlayerCard({ profile, teamName, compact = false }: PlayerCardProps) {
  const { member, overall, attributes, level, xpIntoLevel, xpForNextLevel, league } = profile;
  const xpPct = Math.min(100, Math.round((xpIntoLevel / xpForNextLevel) * 100));

  return (
    <div
      className={`player-card min-w-0 ${RARITY_CLASS[league.rarity]} ${
        compact ? 'w-full max-w-[236px]' : 'w-full max-w-[258px]'
      }`}
    >
      <div className="mb-1 flex items-start justify-between gap-2">
        <div className="shrink-0">
          <div className="font-display tabular text-4xl font-bold leading-none">
            {overall}
          </div>
          <span className="mt-1 inline-block rounded-lg bg-black/15 px-2 py-0.5 font-display text-xs font-bold">
            {member.position}
          </span>
        </div>
        <span className="truncate rounded-full border border-black/15 bg-white/85 px-2.5 py-1 font-display text-[11px] font-bold uppercase text-[#1e293b]">
          {league.icon} {league.label}
        </span>
      </div>

      <div className="my-2 flex justify-center">
        <AvatarSVG config={member.avatar} size={compact ? 72 : 84} />
      </div>

      <div className="truncate text-center font-display text-xl font-bold leading-tight">
        {member.nickname}
      </div>
      <div className="mb-2.5 truncate text-center text-xs font-extrabold opacity-80">
        {member.isGuest ? 'Convidado Avulso' : member.displayName} · {teamName}
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-2xl border-2 border-black/10 bg-white/90 p-2.5 text-center text-[#1e293b]">
        {(['FIN', 'PAS', 'DEF'] as const).map((key) => (
          <div key={key}>
            <div className="text-[10px] font-black text-slate-500">{key}</div>
            <div className="font-display tabular text-lg font-bold">{attributes[key]}</div>
          </div>
        ))}
      </div>

      <div className="mt-2 flex items-center gap-2 text-[11px] font-black">
        <span>NV {level}</span>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/20">
          <div
            className="h-full rounded-full bg-white transition-all duration-300"
            style={{ width: `${xpPct}%` }}
          />
        </div>
        <span>{xpPct}%</span>
      </div>
    </div>
  );
}
