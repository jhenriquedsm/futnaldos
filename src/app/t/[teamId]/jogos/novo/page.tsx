import Link from 'next/link';
import { redirect } from 'next/navigation';
import { NewMatchForm } from '@/components/match/NewMatchForm';
import { loadTeamContext } from '@/lib/data/team-queries';

export default async function NewMatchPage({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  const { teamId } = await params;
  const ctx = await loadTeamContext(teamId);

  const isManager =
    ctx.myMember.member.role === 'admin' || ctx.myMember.member.role === 'captain';
  if (!isManager) {
    redirect(`/t/${teamId}/jogos`);
  }

  return (
    <div className="space-y-5">
      <div>
        <Link
          href={`/t/${teamId}/jogos`}
          className="text-xs font-extrabold uppercase text-[var(--fn-sky-500)] hover:underline"
        >
          ← Voltar para Jogos
        </Link>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Criar Nova Partida</h1>
        <p className="text-sm font-bold text-[var(--text-secondary)]">
          Escolha se é um Racha Interno ou jogo Contra Adversário. Na tela seguinte você já pode sortear os times ou lançar a súmula!
        </p>
      </div>

      <NewMatchForm teamId={ctx.team.id} teamName={ctx.team.name} />
    </div>
  );
}
