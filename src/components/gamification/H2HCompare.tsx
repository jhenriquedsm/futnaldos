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
    <div className="fn-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="fn-badge fn-badge-coral">⚔️ RIVALIDADE · H2H</span>
          <h3 className="mt-1 text-xl font-bold">Quem é Freguês de Quem?</h3>
          <p className="text-xs font-bold text-[var(--text-secondary)]">
            Considera apenas rachas internos em que os dois jogaram em times opostos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Jogador A"
            value={memberAId}
            onChange={(e) => setMemberAId(e.target.value)}
            className="fn-input !w-auto !py-2 !text-sm"
          >
            {regularActive.map((p) => (
              <option key={p.member.id} value={p.member.id}>
                {p.member.nickname}
              </option>
            ))}
          </select>
          <span className="font-display font-bold text-[var(--text-muted)]">VS</span>
          <select
            aria-label="Jogador B"
            value={memberBId}
            onChange={(e) => setMemberBId(e.target.value)}
            className="fn-input !w-auto !py-2 !text-sm"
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
          <div className="grid grid-cols-3 items-center gap-3 text-center">
            <div>
              <div className="flex justify-center">
                <AvatarSVG config={playerA.member.avatar} size={62} />
              </div>
              <div className="mt-1 font-display text-lg font-bold">
                {playerA.member.nickname}
              </div>
              <div className="font-display tabular text-3xl font-bold text-[var(--fn-green-600)]">
                {h2h.winsA} V
              </div>
              <div className="text-xs font-extrabold text-[var(--text-muted)]">
                {h2h.goalsA} gols no confronto
              </div>
            </div>

            <div>
              <span className="fn-badge fn-badge-neutral">
                {h2h.totalMatches} JOGOS
              </span>
              <div className="my-1 font-display text-2xl font-bold text-[var(--text-muted)]">
                VS
              </div>
              <div className="text-xs font-extrabold text-[var(--text-muted)]">
                {h2h.draws} empates
              </div>
            </div>

            <div>
              <div className="flex justify-center">
                <AvatarSVG config={playerB.member.avatar} size={62} />
              </div>
              <div className="mt-1 font-display text-lg font-bold">
                {playerB.member.nickname}
              </div>
              <div className="font-display tabular text-3xl font-bold text-[var(--fn-sky-600)]">
                {h2h.winsB} V
              </div>
              <div className="text-xs font-extrabold text-[var(--text-muted)]">
                {h2h.goalsB} gols no confronto
              </div>
            </div>
          </div>

          <div className="my-4 flex h-4 overflow-hidden rounded-full border-2 border-[var(--border-default)]">
            <div style={{ width: `${pctA}%`, background: 'var(--fn-green-500)' }} />
            <div style={{ width: `${pctD}%`, background: 'var(--border-strong)' }} />
            <div style={{ width: `${pctB}%`, background: 'var(--fn-sky-500)' }} />
          </div>

          <div className="text-center">
            <span className="fn-badge fn-badge-gold">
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
