import Link from 'next/link';
import { BalancedDrawWidget } from '@/components/match/BalancedDrawWidget';
import { DeleteMatchButton } from '@/components/match/DeleteMatchButton';
import { MatchCard } from '@/components/match/MatchCard';
import { loadTeamContext } from '@/lib/data/team-queries';
import { partitionScheduledMatches } from '@/lib/domain/match-schedule';

export default async function MatchesPage({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  const { teamId } = await params;
  const ctx = await loadTeamContext(teamId);

  const isAdmin = ctx.myMember.member.role === 'admin';
  const isManager = isAdmin || ctx.myMember.member.role === 'captain';
  const membersById = new Map(ctx.profiles.map((p) => [p.member.id, p.member]));

  const schedule = partitionScheduledMatches(ctx.matches);
  const completed = ctx.matches.filter((m) => m.status === 'completed');

  const nextMatch = schedule.featuredMatch;

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('pt-BR', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <span className="fn-badge fn-badge-green">⚽ PELADA HÍBRIDA</span>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Jogos, Presença &amp; Sorteio</h1>
          <p className="text-sm font-bold text-[var(--text-secondary)]">
            Acompanhe o próximo racha, sorteie times equilibrados por OVR e consulte o histórico completo.
          </p>
        </div>

        {isManager && (
          <Link href={`/t/${ctx.team.id}/jogos/novo`} className="fn-btn fn-btn-primary w-full sm:w-auto">
            + Novo Jogo / Súmula
          </Link>
        )}
      </div>

      {nextMatch && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">
                {schedule.featuredIsOverdue ? '⚠️ Jogo Pendente' : '📅 Próximo Jogo'}
              </h2>
              <p className="text-xs font-extrabold text-[var(--text-secondary)]">
                {nextMatch.team_a_name} × {nextMatch.team_b_name} ·{' '}
                {formatDate(nextMatch.played_at)}
                {nextMatch.location ? ` · ${nextMatch.location}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/t/${ctx.team.id}/jogos/${nextMatch.id}`}
                className="fn-btn fn-btn-sky fn-btn-sm"
              >
                Abrir Súmula →
              </Link>
              {isAdmin && (
                <DeleteMatchButton
                  key={nextMatch.id}
                  teamId={ctx.team.id}
                  matchId={nextMatch.id}
                  matchStatus={nextMatch.status}
                  compact
                />
              )}
            </div>
          </div>
          <BalancedDrawWidget
            key={nextMatch.id}
            teamId={ctx.team.id}
            matchId={nextMatch.id}
            teamAName={nextMatch.team_a_name}
            teamBName={nextMatch.team_b_name}
            isManager={isManager}
            profiles={ctx.profiles}
            attendance={ctx.attendance.filter((a) => a.match_id === nextMatch.id)}
          />
        </section>
      )}

      {schedule.secondaryScheduled.length > 0 && (
        <section id="pendentes" className="space-y-3">
          <h2 className="text-xl font-bold">
            📋 Outros Jogos Agendados &amp; Pendentes ({schedule.secondaryScheduled.length})
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {schedule.secondaryScheduled.map(({ match, isOverdue }) => (
              <div
                key={match.id}
                className={`fn-card flex min-w-0 flex-col justify-between gap-3 p-4 ${
                  isOverdue ? 'border-[var(--fn-coral-500)]' : ''
                }`}
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`fn-badge !text-[11px] ${
                          isOverdue ? 'fn-badge-coral' : 'fn-badge-gold'
                        }`}
                      >
                        {isOverdue ? '⚠️ PENDENTE (PASSADO)' : '📅 AGENDADO'}
                      </span>
                      <span
                        className={`fn-badge !text-[11px] ${
                          match.mode === 'racha' ? 'fn-badge-sky' : 'fn-badge-purple'
                        }`}
                      >
                        {match.mode === 'racha' ? '👕 RACHA' : '🏟️ ADVERSÁRIO'}
                      </span>
                    </div>
                    <span className="text-xs font-extrabold text-[var(--text-secondary)]">
                      {formatDate(match.played_at)}
                    </span>
                  </div>

                  <div>
                    <div className="font-display text-lg font-bold">
                      {match.team_a_name} × {match.team_b_name}
                    </div>
                    {match.location && (
                      <div className="text-xs font-bold text-[var(--text-muted)]">
                        📍 {match.location}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-dashed border-[var(--border-default)] pt-3">
                  <Link
                    href={`/t/${ctx.team.id}/jogos/${match.id}`}
                    className="fn-btn fn-btn-sky fn-btn-sm"
                  >
                    Abrir / Súmula →
                  </Link>
                  {isAdmin && (
                    <DeleteMatchButton
                      teamId={ctx.team.id}
                      matchId={match.id}
                      matchStatus={match.status}
                      compact
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-xl font-bold">
          📜 Histórico de Partidas ({completed.length})
        </h2>
        {completed.length === 0 ? (
          <div className="fn-card p-8 text-center text-sm font-bold text-[var(--text-secondary)]">
            Chuteira limpa demais! Nenhum jogo concluído ainda.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {completed.map((match) => (
              <MatchCard
                key={match.id}
                teamId={ctx.team.id}
                match={match}
                membersById={membersById}
                stats={ctx.stats}
                tallies={ctx.voteTallies}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
