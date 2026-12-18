import Link from 'next/link';
import { redirect } from 'next/navigation';
import { VotingPanel } from '@/components/gamification/VotingPanel';
import { BalancedDrawWidget } from '@/components/match/BalancedDrawWidget';
import { DeleteMatchButton } from '@/components/match/DeleteMatchButton';
import { SumulaEditor } from '@/components/match/SumulaEditor';
import { loadTeamContext } from '@/lib/data/team-queries';
import { getVotingEligibleParticipants } from '@/lib/domain/sumula';

export default async function MatchDetailPage({
  params,
}: {
  params: Promise<{ teamId: string; matchId: string }>;
}) {
  const { teamId, matchId } = await params;
  const ctx = await loadTeamContext(teamId);

  const match = ctx.matches.find((m) => m.id === matchId);
  if (!match) redirect(`/t/${teamId}/jogos`);

  const isAdmin = ctx.myMember.member.role === 'admin';
  const isManager = isAdmin || ctx.myMember.member.role === 'captain';
  const matchAttendance = ctx.attendance.filter((a) => a.match_id === match.id);
  const matchStats = ctx.stats.filter((s) => s.match_id === match.id);
  const membersById = new Map(ctx.profiles.map((p) => [p.member.id, p.member]));

  const participants = matchStats
    .map((stat) => {
      const member = membersById.get(stat.member_id);
      return member ? { member, stat } : null;
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const votingParticipants = getVotingEligibleParticipants(participants);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <Link
            href={`/t/${teamId}/jogos`}
            className="text-xs font-extrabold uppercase text-[var(--fn-sky-500)] hover:underline"
          >
            ← Voltar para Jogos
          </Link>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
            {match.team_a_name} × {match.team_b_name}
          </h1>
          <p className="text-sm font-bold text-[var(--text-secondary)]">
            {new Date(match.played_at).toLocaleDateString('pt-BR', {
              weekday: 'long',
              day: '2-digit',
              month: 'long',
              hour: '2-digit',
              minute: '2-digit',
            })}
            {match.location ? ` · ${match.location}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`fn-badge ${
              match.status === 'completed' ? 'fn-badge-green' : 'fn-badge-gold'
            }`}
          >
            {match.status === 'completed' ? '✅ CONCLUÍDO' : '📅 AGENDADO'}
          </span>
          {isAdmin && (
            <DeleteMatchButton
              teamId={ctx.team.id}
              matchId={match.id}
              matchStatus={match.status}
              redirectTo={`/t/${ctx.team.id}/jogos`}
            />
          )}
        </div>
      </div>

      {/* Presença & Sorteio quando agendado */}
      {match.status === 'scheduled' && (
        <BalancedDrawWidget
          teamId={ctx.team.id}
          matchId={match.id}
          teamAName={match.team_a_name}
          teamBName={match.team_b_name}
          isManager={isManager}
          profiles={ctx.profiles}
          attendance={matchAttendance}
        />
      )}

      {/* Súmula Rápida */}
      <SumulaEditor
        teamId={ctx.team.id}
        match={match}
        profiles={ctx.profiles}
        attendance={matchAttendance}
        existingStats={matchStats}
        isManager={isManager}
      />

      {/* Votação Pós-Jogo */}
      <section id="votacao">
        <VotingPanel
          teamId={ctx.team.id}
          match={match}
          bagreEnabled={ctx.team.bagre_voting_enabled}
          isManager={isManager}
          currentUserId={ctx.userId}
          participants={votingParticipants}
          tallies={ctx.voteTallies}
          myVotes={ctx.myVotes}
        />
      </section>
    </div>
  );
}
