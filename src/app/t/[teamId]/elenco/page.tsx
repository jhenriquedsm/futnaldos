import { TeamSquadClient } from '@/components/teams/TeamSquadClient';
import { loadTeamContext } from '@/lib/data/team-queries';

export default async function SquadPage({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  const { teamId } = await params;
  const ctx = await loadTeamContext(teamId);

  return (
    <div className="space-y-5">
      <div>
        <span className="fn-badge fn-badge-purple">🃏 ELENCO &amp; RESENHA</span>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Cartinhas, Medalhas &amp; Rivalidade</h1>
        <p className="text-sm font-bold text-[var(--text-secondary)]">
          Veja a evolução da galera, convide novos jogadores e compare confrontos diretos (H2H).
        </p>
      </div>

      <TeamSquadClient
        team={ctx.team}
        myMember={ctx.myMember}
        profiles={ctx.profiles}
        matches={ctx.matches}
        stats={ctx.stats}
      />
    </div>
  );
}
