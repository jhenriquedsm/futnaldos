'use client';

import { useMemo, useState } from 'react';
import { AvatarSVG } from '@/components/ui/AvatarSVG';
import { computeHeadToHead } from '@/lib/domain/rankings';
import type { ComputedMemberProfile } from '@/lib/domain/compute-team-state';
import type { MatchPlayerStatRow, MatchRow } from '@/types/database';

interface H2HCompareProps {
  profiles: ComputedMemberProfile[];
  matches: MatchRow[];
  stats: MatchPlayerStatRow[];
  defaultMemberAId?: string;
}

export function H2HCompare({
  profiles,
  matches,
  stats,
  defaultMemberAId,
}: H2HCompareProps) {
  const regularActive = useMemo(
    () => profiles.filter((p) => p.member.isActive && !p.member.isGuest),
    [profiles]
  );

  const initialA =
    defaultMemberAId && regularActive.some((p) => p.member.id === defaultMemberAId)
      ? defaultMemberAId
      : regularActive[0]?.member.id ?? '';
  const initialB =
    regularActive.find((p) => p.member.id !== initialA)?.member.id ?? '';

  const [memberAId, setMemberAId] = useState(initialA);
  const [memberBId, setMemberBId] = useState(initialB);

  const playerA = regularActive.find((p) => p.member.id === memberAId);
  const playerB = regularActive.find((p) => p.member.id === memberBId);

  const h2h = useMemo(
    () => computeHeadToHead(memberAId, memberBId, matches, stats),
    [memberAId, memberBId, matches, stats]
  );

  if (regularActive.length < 2) {
    return (
      <div className="fn-card p-6 text-center text-sm font-bold text-[var(--text-secondary)]">
        ⚔️ Convide pelo menos 2 jogadores para desbloquear o comparativo de Rivalidade Head-to-Head!
      </div>
    );
  }

  const tot = h2h.totalMatches || 1;
  const pctA = h2h.totalMatches ? Math.round((h2h.winsA / tot) * 100) : 33;
  const pctD = h2h.totalMatches ? Math.round((h2h.draws / tot) * 100) : 34;
  const pctB = 100 - pctA - pctD;

  return (
    <div className="fn-card p-4 sm:p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="min-w-0">
          <span className="fn-badge fn-badge-coral">⚔️ RIVALIDADE · H2H</span>
          <h3 className="mt-1 text-lg font-bold sm:text-xl">Quem é Freguês de Quem?</h3>
          <p className="text-xs font-bold text-[var(--text-secondary)]">
            Considera apenas rachas internos em que os dois jogaram em times opostos.
          </p>
        </div>

        <div className="grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:flex sm:w-auto">
          <select
            aria-label="Jogador A"
            value={memberAId}
            onChange={(e) => setMemberAId(e.target.value)}
            className="fn-input min-w-0 !py-2 sm:!w-auto sm:!text-sm"
          >
            {regularActive.map((p) => (
              <option key={p.member.id} value={p.member.id}>
                {p.member.nickname}
              </option>
            ))}
          </select>
          <span className="font-display text-xs font-bold text-[var(--text-muted)] sm:text-sm">VS</span>
          <select
            aria-label="Jogador B"
            value={memberBId}
            onChange={(e) => setMemberBId(e.target.value)}
            className="fn-input min-w-0 !py-2 sm:!w-auto sm:!text-sm"
          >
            {regularActive.map((p) => (
              <option key={p.member.id} value={p.member.id}>
                {p.member.nickname}
              </option>
            ))}
          </select>
        </div>
      </div>

      {playerA && playerB && (
        <>
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 text-center sm:gap-3">
            <div className="min-w-0">
              <div className="flex justify-center">
                <AvatarSVG config={playerA.member.avatar} size={56} />
              </div>
              <div className="mt-1 truncate font-display text-sm font-bold sm:text-lg">
                {playerA.member.nickname}
              </div>
              <div className="font-display tabular text-2xl font-bold text-[var(--stat-green)] sm:text-3xl">
                {h2h.winsA} V
              </div>
              <div className="text-[11px] font-extrabold text-[var(--text-muted)] sm:text-xs">
                {h2h.goalsA} gols
              </div>
            </div>

            <div className="px-1">
              <span className="fn-badge fn-badge-neutral !text-[10px] sm:!text-xs">
                {h2h.totalMatches} JOGOS
              </span>
              <div className="my-1 font-display text-xl font-bold text-[var(--text-muted)] sm:text-2xl">
                VS
              </div>
              <div className="text-[11px] font-extrabold text-[var(--text-muted)] sm:text-xs">
                {h2h.draws} emp.
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex justify-center">
                <AvatarSVG config={playerB.member.avatar} size={56} />
              </div>
              <div className="mt-1 truncate font-display text-sm font-bold sm:text-lg">
                {playerB.member.nickname}
              </div>
              <div className="font-display tabular text-2xl font-bold text-[var(--stat-sky)] sm:text-3xl">
                {h2h.winsB} V
              </div>
              <div className="text-[11px] font-extrabold text-[var(--text-muted)] sm:text-xs">
                {h2h.goalsB} gols
              </div>
            </div>
          </div>

          <div className="my-4 flex h-4 overflow-hidden rounded-full border-2 border-[var(--border-default)]">
            <div style={{ width: `${pctA}%`, background: 'var(--fn-green-500)' }} />
            <div style={{ width: `${pctD}%`, background: 'var(--border-strong)' }} />
            <div style={{ width: `${pctB}%`, background: 'var(--fn-sky-500)' }} />
          </div>

          <div className="text-center">
            <span className="fn-badge fn-badge-gold fn-badge-wrap">
              {h2h.freguesSide === 'B'
                ? `🔥 ${playerB.member.nickname} é freguês oficial de ${playerA.member.nickname}!`
                : h2h.freguesSide === 'A'
                ? `🔥 ${playerA.member.nickname} é freguês oficial de ${playerB.member.nickname}!`
                : h2h.tag}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
