import { RankingsView } from '@/components/match/RankingsView';
import { loadTeamContext } from '@/lib/data/team-queries';

export default async function RankingsPage({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  const { teamId } = await params;
  const ctx = await loadTeamContext(teamId);

  return (
    <div className="space-y-5">
      <div>
        <span className="fn-badge fn-badge-gold">🏆 TABELAS DA TEMPORADA</span>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Rankings &amp; Pódio Top 3</h1>
        <p className="text-sm font-bold text-[var(--text-secondary)]">
          Artilheiros, Garçons, MVP Geral, Aproveitamento (mín. 3 jogos) e Xerife de{' '}
          <strong>{ctx.team.name}</strong>.
        </p>
      </div>

      <RankingsView profiles={ctx.profiles} />
    </div>
  );
}
