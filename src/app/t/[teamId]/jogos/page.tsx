import Link from 'next/link';
import { BalancedDrawWidget } from '@/components/match/BalancedDrawWidget';
import { MatchCard } from '@/components/match/MatchCard';
import { loadTeamContext } from '@/lib/data/team-queries';

export default async function MatchesPage({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  const { teamId } = await params;
  const ctx = await loadTeamContext(teamId);

  const isManager =
    ctx.myMember.member.role === 'admin' || ctx.myMember.member.role === 'captain';
  const membersById = new Map(ctx.profiles.map((p) => [p.member.id, p.member]));

  const scheduled = [...ctx.matches]
    .filter((m) => m.status === 'scheduled')
    .sort((a, b) => new Date(a.played_at).getTime() - new Date(b.played_at).getTime());
  const completed = ctx.matches.filter((m) => m.status === 'completed');

  const nextMatch = scheduled[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="fn-badge fn-badge-green">⚽ PELADA HÍBRIDA</span>
          <h1 className="mt-1 text-3xl font-bold">Jogos, Presença &amp; Sorteio</h1>
          <p className="text-sm font-bold text-[var(--text-secondary)]">
            Acompanhe o próximo racha, sorteie times equilibrados por OVR e consulte o histórico completo.
          </p>
        </div>

        {isManager && (
          <Link href={`/t/${ctx.team.id}/jogos/novo`} className="fn-btn fn-btn-primary">
            + Novo Jogo / Súmula
          </Link>
        )}
      </div>

      {nextMatch && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">📅 Próximo Jogo</h2>
            <Link
              href={`/t/${ctx.team.id}/jogos/${nextMatch.id}`}
              className="fn-btn fn-btn-sky fn-btn-sm"
            >
              Abrir Súmula →
            </Link>
          </div>
          <BalancedDrawWidget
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
