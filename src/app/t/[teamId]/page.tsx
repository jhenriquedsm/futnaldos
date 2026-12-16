import Link from 'next/link';
import { DivisionLadder } from '@/components/gamification/DivisionLadder';
import { PlayerCard } from '@/components/gamification/PlayerCard';
import { AttendanceWidget } from '@/components/match/AttendanceWidget';
import { MatchCard } from '@/components/match/MatchCard';
import { loadTeamContext } from '@/lib/data/team-queries';
import { partitionScheduledMatches } from '@/lib/domain/match-schedule';

export default async function TeamHomePage({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  const { teamId } = await params;
  const ctx = await loadTeamContext(teamId);

  const isManager =
    ctx.myMember.member.role === 'admin' || ctx.myMember.member.role === 'captain';
  const membersById = new Map(ctx.profiles.map((p) => [p.member.id, p.member]));

  const schedule = partitionScheduledMatches(ctx.matches);
  const upcomingMatch = schedule.featuredMatch;

  const lastCompleted = ctx.matches.find((m) => m.status === 'completed');
  const openVotingMatch = ctx.matches.find((m) => m.voting_status === 'open');

  const myAtt = upcomingMatch
    ? ctx.attendance.find(
        (a) => a.match_id === upcomingMatch.id && a.member_id === ctx.myMember.member.id
      )?.status ?? null
    : null;

  const confirmedCount = upcomingMatch
    ? ctx.attendance.filter(
        (a) => a.match_id === upcomingMatch.id && a.status === 'yes'
      ).length
    : 0;

  return (
    <div className="space-y-6">
      {/* HERO: PRÓXIMO JOGO OU CTA PARA CRIAR */}
      <section className="rounded-3xl border-3 border-[#2d6a00] bg-gradient-to-br from-[#22c55e] via-[#58cc02] to-[#1cb0f6] p-6 text-white shadow-[0_6px_0_#2d6a00]">
        {upcomingMatch ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full border border-white/40 bg-black/20 px-3 py-1 font-mono text-xs font-bold">
                {schedule.featuredIsOverdue ? '⚠️ JOGO PENDENTE' : '📅 PRÓXIMO JOGO'} ·{' '}
                {new Date(upcomingMatch.played_at).toLocaleDateString('pt-BR', {
                  weekday: 'short',
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
              <span className="rounded-full bg-black/25 px-3 py-1 font-display text-xs font-bold">
                ✅ {confirmedCount} confirmados
              </span>
            </div>

            <div>
              <h1 className="text-3xl font-bold drop-shadow-sm">
                {upcomingMatch.team_a_name} × {upcomingMatch.team_b_name}
              </h1>
              <p className="mt-1 text-sm font-bold opacity-95">
                {upcomingMatch.location || ctx.team.schedule_label} · Confirme presença para manter seu Streak!
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <AttendanceWidget
                teamId={ctx.team.id}
                matchId={upcomingMatch.id}
                myMemberId={ctx.myMember.member.id}
                currentStatus={myAtt}
              />
              <Link
                href={`/t/${ctx.team.id}/jogos/${upcomingMatch.id}`}
                className="fn-btn fn-btn-outline fn-btn-sm"
              >
                🎲 Ver Lista / Súmula
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="rounded-full bg-black/20 px-3 py-1 font-mono text-xs font-bold">
                ⚽ {ctx.team.schedule_label}
              </span>
              <h1 className="mt-2 text-3xl font-bold">{ctx.team.name}</h1>
              <p className="mt-1 text-sm font-bold opacity-95">
                Chuteira limpa demais! {isManager ? 'Agende o próximo jogo ou lance a súmula agora.' : 'Aguardando o próximo jogo ser agendado.'}
              </p>
            </div>
            {isManager && (
              <Link href={`/t/${ctx.team.id}/jogos/novo`} className="fn-btn fn-btn-gold">
                + Novo Jogo / Súmula
              </Link>
            )}
          </div>
        )}
      </section>

      {/* ALERTA DE JOGOS ANTIGOS PENDENTES */}
      {schedule.pendingOtherCount > 0 && (
        <Link
          href={`/t/${ctx.team.id}/jogos#pendentes`}
          className="fn-card fn-card-interactive flex flex-wrap items-center justify-between gap-3 border-[var(--fn-coral-500)] bg-[var(--fn-coral-100)] p-4"
        >
          <div>
            <div className="font-display text-base font-bold text-[var(--fn-coral-text)]">
              ⚠️ {schedule.pendingOtherCount}{' '}
              {schedule.pendingOtherCount === 1
                ? 'jogo anterior em aberto'
                : 'jogos anteriores em aberto'}
            </div>
            <p className="text-xs font-extrabold text-[var(--text-secondary)]">
              Feche a súmula ou exclua jogos antigos que não ocorreram.
            </p>
          </div>
          <span className="fn-btn fn-btn-coral fn-btn-sm">Ver Pendentes →</span>
        </Link>
      )}

      {/* ALERTA DE VOTAÇÃO ABERTA */}
      {openVotingMatch && (
        <Link
          href={`/t/${ctx.team.id}/jogos/${openVotingMatch.id}#votacao`}
          className="fn-card fn-card-interactive flex flex-wrap items-center justify-between gap-3 border-[var(--fn-gold-500)] bg-[var(--fn-gold-100)] p-4"
        >
          <div>
            <div className="font-display text-lg font-bold text-[var(--fn-gold-text)]">
              🗳️ Votação da Rodada Aberta!
            </div>
            <p className="text-xs font-extrabold text-[var(--text-secondary)]">
              Vote anonimamente no Craque do Jogo (MVP), Garçom, Paredão e Bagre!
            </p>
          </div>
          <span className="fn-btn fn-btn-gold fn-btn-sm">Votar Agora →</span>
        </Link>
      )}

      {/* MEU RESUMO + MINHA CARTINHA */}
      <div className="grid gap-6 lg:grid-cols-[1fr_270px]">
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="fn-card p-4 text-center">
              <div className="text-[11px] font-black uppercase text-[var(--text-muted)]">
                Seus Gols
              </div>
              <div className="mt-1 font-display tabular text-3xl font-bold text-[var(--fn-green-600)]">
                {ctx.myMember.goals}
              </div>
            </div>
            <div className="fn-card p-4 text-center">
              <div className="text-[11px] font-black uppercase text-[var(--text-muted)]">
                Assists
              </div>
              <div className="mt-1 font-display tabular text-3xl font-bold text-[var(--fn-sky-600)]">
                {ctx.myMember.assists}
              </div>
            </div>
            <div className="fn-card p-4 text-center">
              <div className="text-[11px] font-black uppercase text-[var(--text-muted)]">
                MVPs
              </div>
              <div className="mt-1 font-display tabular text-3xl font-bold text-[var(--fn-gold-600)]">
                {ctx.myMember.awards.mvp} 👑
              </div>
            </div>
            <div className="fn-card p-4 text-center">
              <div className="text-[11px] font-black uppercase text-[var(--text-muted)]">
                Streak
              </div>
              <div className="mt-1 font-display tabular text-3xl font-bold text-[var(--fn-orange-500)]">
                {ctx.myMember.currentStreak} 🔥
              </div>
            </div>
          </div>

          <div className="fn-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">🪜 Sua Trilha de Ligas</h2>
              <span className="fn-badge fn-badge-purple font-mono">
                {ctx.myMember.totalXp} XP
              </span>
            </div>
            <DivisionLadder totalXp={ctx.myMember.totalXp} />
          </div>

          {lastCompleted && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">⚽ Último Resultado</h2>
                <Link
                  href={`/t/${ctx.team.id}/jogos`}
                  className="text-xs font-extrabold text-[var(--fn-sky-500)] hover:underline"
                >
                  Ver todos os jogos →
                </Link>
              </div>
              <MatchCard
                teamId={ctx.team.id}
                match={lastCompleted}
                membersById={membersById}
                stats={ctx.stats}
                tallies={ctx.voteTallies}
              />
            </div>
          )}
        </div>

        <div className="flex flex-col items-center gap-3">
          <PlayerCard profile={ctx.myMember} teamName={ctx.team.name} />
          <Link href={`/t/${ctx.team.id}/elenco`} className="fn-btn fn-btn-outline fn-btn-sm w-full">
            Ver Elenco &amp; Conquistas
          </Link>
        </div>
      </div>
    </div>
  );
}
