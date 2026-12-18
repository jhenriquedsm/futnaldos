import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AuthForm } from '@/components/auth/AuthForm';
import { PreviewToolbar } from '@/components/dev/PreviewToolbar';
import { DivisionLadder } from '@/components/gamification/DivisionLadder';
import { PlayerCard } from '@/components/gamification/PlayerCard';
import { VotingPanel } from '@/components/gamification/VotingPanel';
import { AppShell } from '@/components/layout/AppShell';
import { AttendanceWidget } from '@/components/match/AttendanceWidget';
import { BalancedDrawWidget } from '@/components/match/BalancedDrawWidget';
import { DeleteMatchButton } from '@/components/match/DeleteMatchButton';
import { MatchCard } from '@/components/match/MatchCard';
import { RankingsView } from '@/components/match/RankingsView';
import { SumulaEditor } from '@/components/match/SumulaEditor';
import { ProfileEditorForm } from '@/components/profile/ProfileEditorForm';
import { TeamsHubClient } from '@/components/teams/TeamsHubClient';
import { TeamSquadClient } from '@/components/teams/TeamSquadClient';
import { AvatarSVG } from '@/components/ui/AvatarSVG';
import { ThemeToggleButton } from '@/components/ui/ThemeToggleButton';
import {
  buildPreviewData,
  isDevPreviewAllowed,
  PREVIEW_SCREENS,
  type PreviewScreenId,
} from '@/lib/dev/preview-fixtures';
import { partitionScheduledMatches } from '@/lib/domain/match-schedule';
import { getVotingEligibleParticipants } from '@/lib/domain/sumula';
import type { TeamRole } from '@/types/database';

export default async function DevPreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ screen?: string[] }>;
  searchParams: Promise<{ chrome?: string; role?: string }>;
}) {
  if (!isDevPreviewAllowed(process.env.NODE_ENV)) {
    notFound();
  }

  const { screen: screenSegments } = await params;
  const { chrome, role } = await searchParams;
  const requested = (screenSegments?.[0] ?? 'home') as PreviewScreenId;
  const activeScreen: PreviewScreenId = PREVIEW_SCREENS.includes(requested)
    ? requested
    : 'home';
  const showChrome = chrome !== '0';

  const data = buildPreviewData();
  const effectiveRole: TeamRole =
    role === 'player' || role === 'captain' || role === 'admin'
      ? role
      : data.myMember.member.role;
  const isManager = effectiveRole === 'admin' || effectiveRole === 'captain';
  const isAdmin = effectiveRole === 'admin';
  const membersById = new Map(data.profiles.map((p) => [p.member.id, p.member]));

  const renderHomeContent = (withUpcoming: boolean) => {
    const filteredMatches = withUpcoming
      ? data.matches
      : data.matches.filter((m) => m.status === 'completed');
    const schedule = partitionScheduledMatches(filteredMatches);
    const upcomingMatch = schedule.featuredMatch;
    const lastCompleted = filteredMatches.find((m) => m.status === 'completed');
    const openVotingMatch = filteredMatches.find((m) => m.voting_status === 'open');
    const myAtt = upcomingMatch
      ? data.attendance.find(
          (a) =>
            a.match_id === upcomingMatch.id &&
            a.member_id === data.myMember.member.id
        )?.status ?? null
      : null;
    const confirmedCount = upcomingMatch
      ? data.attendance.filter(
          (a) => a.match_id === upcomingMatch.id && a.status === 'yes'
        ).length
      : 0;

    return (
      <div className="space-y-6">
        <section className="rounded-3xl border-3 border-[#2d6a00] bg-gradient-to-br from-[#22c55e] via-[#58cc02] to-[#1cb0f6] p-4 text-white shadow-[0_6px_0_#2d6a00] sm:p-6">
          {upcomingMatch ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full border border-white/40 bg-black/20 px-3 py-1 font-mono text-xs font-bold">
                  📅 PRÓXIMO JOGO · qua, 20 de jan, 20:00
                </span>
                <span className="rounded-full bg-black/25 px-3 py-1 font-display text-xs font-bold">
                  ✅ {confirmedCount} confirmados
                </span>
              </div>
              <div>
                <h1 className="text-2xl font-bold leading-tight drop-shadow-sm sm:text-3xl">
                  {upcomingMatch.team_a_name} × {upcomingMatch.team_b_name}
                </h1>
                <p className="mt-1 text-sm font-bold opacity-95">
                  {upcomingMatch.location} · Confirme presença para manter seu Streak!
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <AttendanceWidget
                  teamId={data.team.id}
                  matchId={upcomingMatch.id}
                  myMemberId={data.myMember.member.id}
                  currentStatus={myAtt}
                />
                <Link
                  href="/dev/preview/jogo"
                  className="fn-btn fn-btn-outline fn-btn-sm w-full sm:w-auto"
                >
                  🎲 Ver Lista / Súmula
                </Link>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <div className="min-w-0">
                <span className="inline-block rounded-full bg-black/20 px-3 py-1 font-mono text-xs font-bold">
                  ⚽ {data.team.schedule_label}
                </span>
                <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{data.team.name}</h1>
                <p className="mt-1 text-sm font-bold opacity-95">
                  Chuteira limpa demais! Agende o próximo jogo ou lance a súmula agora.
                </p>
              </div>
              {isManager && (
                <Link href="/dev/preview/jogos" className="fn-btn fn-btn-gold w-full sm:w-auto">
                  + Novo Jogo / Súmula
                </Link>
              )}
            </div>
          )}
        </section>

        {schedule.pendingOtherCount > 0 && (
          <Link
            href="/dev/preview/jogos#pendentes"
            className="fn-card fn-card-interactive flex flex-wrap items-center justify-between gap-3 border-[var(--fn-coral-500)] bg-[var(--fn-coral-100)] p-4"
          >
            <div className="min-w-0">
              <div className="font-display text-base font-bold text-[var(--fn-coral-text)]">
                ⚠️ {schedule.pendingOtherCount} jogo anterior em aberto
              </div>
              <p className="text-xs font-extrabold text-[var(--text-secondary)]">
                Feche a súmula ou exclua jogos antigos que não ocorreram.
              </p>
            </div>
            <span className="fn-btn fn-btn-coral fn-btn-sm w-full sm:w-auto">Ver Pendentes →</span>
          </Link>
        )}

        {openVotingMatch && (
          <Link
            href="/dev/preview/jogo#votacao"
            className="fn-card fn-card-interactive flex flex-wrap items-center justify-between gap-3 border-[var(--fn-gold-500)] bg-[var(--fn-gold-100)] p-4"
          >
            <div className="min-w-0">
              <div className="font-display text-lg font-bold text-[var(--fn-gold-text)]">
                🗳️ Votação da Rodada Aberta!
              </div>
              <p className="text-xs font-extrabold text-[var(--text-secondary)]">
                Vote anonimamente no Craque do Jogo (MVP), Garçom, Xerife e Bagre!
              </p>
            </div>
            <span className="fn-btn fn-btn-gold fn-btn-sm w-full sm:w-auto">Votar Agora →</span>
          </Link>
        )}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_272px]">
          <div className="min-w-0 space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="fn-card p-3.5 text-center sm:p-4">
                <div className="text-[11px] font-black uppercase text-[var(--text-muted)]">Seus Gols</div>
                <div className="mt-1 font-display tabular text-3xl font-bold text-[var(--stat-green)]">
                  {data.myMember.goals}
                </div>
              </div>
              <div className="fn-card p-3.5 text-center sm:p-4">
                <div className="text-[11px] font-black uppercase text-[var(--text-muted)]">Assists</div>
                <div className="mt-1 font-display tabular text-3xl font-bold text-[var(--stat-sky)]">
                  {data.myMember.assists}
                </div>
              </div>
              <div className="fn-card p-3.5 text-center sm:p-4">
                <div className="text-[11px] font-black uppercase text-[var(--text-muted)]">MVPs</div>
                <div className="mt-1 inline-flex items-center justify-center gap-1 font-display tabular text-3xl font-bold text-[var(--stat-gold)]">
                  <span>{data.myMember.awards.mvp}</span>
                  <span className="text-2xl">👑</span>
                </div>
              </div>
              <div className="fn-card p-3.5 text-center sm:p-4">
                <div className="text-[11px] font-black uppercase text-[var(--text-muted)]">Streak</div>
                <div className="mt-1 inline-flex items-center justify-center gap-1 font-display tabular text-3xl font-bold text-[var(--stat-orange)]">
                  <span>{data.myMember.currentStreak}</span>
                  <span className="text-2xl">🔥</span>
                </div>
              </div>
            </div>

            <div className="fn-card space-y-3 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold">🪜 Sua Trilha de Ligas</h2>
                <span className="fn-badge fn-badge-purple font-mono">
                  {data.myMember.totalXp} XP
                </span>
              </div>
              <DivisionLadder totalXp={data.myMember.totalXp} />
            </div>

            {lastCompleted && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-bold">⚽ Último Resultado</h2>
                  <Link
                    href="/dev/preview/jogos"
                    className="text-xs font-extrabold text-[var(--fn-sky-500)] hover:underline"
                  >
                    Ver todos os jogos →
                  </Link>
                </div>
                <MatchCard
                  teamId={data.team.id}
                  match={lastCompleted}
                  membersById={membersById}
                  stats={data.stats}
                  tallies={data.voteTallies}
                />
              </div>
            )}
          </div>

          <div className="min-w-0 flex flex-col items-center gap-3">
            <PlayerCard profile={data.myMember} teamName={data.team.name} />
            <Link
              href="/dev/preview/elenco"
              className="fn-btn fn-btn-outline fn-btn-sm w-full max-w-[258px]"
            >
              Ver Elenco &amp; Conquistas
            </Link>
          </div>
        </div>
      </div>
    );
  };

  const renderInShell = (content: React.ReactNode) => (
    <AppShell
      currentTeam={data.team}
      userTeams={data.userTeams}
      myRole={effectiveRole}
      myLevel={data.myMember.level}
      myStreak={data.myMember.currentStreak}
      myXpIntoLevel={data.myMember.xpIntoLevel}
      myXpForNextLevel={data.myMember.xpForNextLevel}
    >
      {content}
    </AppShell>
  );

  let body: React.ReactNode;

  switch (activeScreen) {
    case 'home':
      body = renderInShell(renderHomeContent(true));
      break;
    case 'home-empty':
      body = renderInShell(renderHomeContent(false));
      break;
    case 'rankings':
      body = renderInShell(
        <div className="space-y-5">
          <div>
            <span className="fn-badge fn-badge-gold">🏆 TABELAS DA TEMPORADA</span>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Rankings &amp; Pódio Top 3</h1>
            <p className="text-sm font-bold text-[var(--text-secondary)]">
              Artilheiros, Garçons, MVP Geral, Aproveitamento (mín. 3 jogos) e Xerife de{' '}
              <strong>{data.team.name}</strong>.
            </p>
          </div>
          <RankingsView profiles={data.profiles} />
        </div>
      );
      break;
    case 'elenco':
      body = renderInShell(
        <div className="space-y-5">
          <div>
            <span className="fn-badge fn-badge-purple">🃏 ELENCO &amp; RESENHA</span>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Cartinhas, Medalhas &amp; Rivalidade</h1>
            <p className="text-sm font-bold text-[var(--text-secondary)]">
              Veja a evolução da galera, convide novos jogadores e compare confrontos diretos (H2H).
            </p>
          </div>
          <TeamSquadClient
            team={data.team}
            myMember={data.myMember}
            profiles={data.profiles}
            matches={data.matches}
            stats={data.stats}
          />
        </div>
      );
      break;
    case 'jogos': {
      const schedule = partitionScheduledMatches(data.matches);
      const completed = data.matches.filter((m) => m.status === 'completed');
      const nextMatch = schedule.featuredMatch;
      body = renderInShell(
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="fn-badge fn-badge-green">⚽ PELADA HÍBRIDA</span>
              <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Jogos, Presença &amp; Sorteio</h1>
              <p className="text-sm font-bold text-[var(--text-secondary)]">
                Acompanhe o próximo racha, sorteie times equilibrados por OVR e consulte o histórico completo.
              </p>
            </div>
            {isManager && (
              <Link href="/dev/preview/jogo" className="fn-btn fn-btn-primary w-full sm:w-auto">
                + Novo Jogo / Súmula
              </Link>
            )}
          </div>
          {nextMatch && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-xl font-bold">📅 Próximo Jogo</h2>
                  <p className="text-xs font-extrabold text-[var(--text-secondary)]">
                    {nextMatch.team_a_name} × {nextMatch.team_b_name} · {nextMatch.location}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link href="/dev/preview/jogo" className="fn-btn fn-btn-sky fn-btn-sm">
                    Abrir Súmula →
                  </Link>
                  {isAdmin && (
                    <DeleteMatchButton
                      teamId={data.team.id}
                      matchId={nextMatch.id}
                      matchStatus={nextMatch.status}
                      compact
                    />
                  )}
                </div>
              </div>
              <BalancedDrawWidget
                teamId={data.team.id}
                matchId={nextMatch.id}
                teamAName={nextMatch.team_a_name}
                teamBName={nextMatch.team_b_name}
                isManager={isManager}
                profiles={data.profiles}
                attendance={data.attendance.filter((a) => a.match_id === nextMatch.id)}
              />
            </section>
          )}
          <section className="space-y-3">
            <h2 className="text-xl font-bold">📜 Histórico de Partidas ({completed.length})</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {completed.map((match) => (
                <MatchCard
                  key={match.id}
                  teamId={data.team.id}
                  match={match}
                  membersById={membersById}
                  stats={data.stats}
                  tallies={data.voteTallies}
                />
              ))}
            </div>
          </section>
        </div>
      );
      break;
    }
    case 'jogo': {
      const match = data.completedMatch;
      const matchStats = data.stats.filter((s) => s.match_id === match.id);
      const participants = matchStats
        .map((stat) => {
          const member = membersById.get(stat.member_id);
          return member ? { member, stat } : null;
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x));
      const votingParticipants = getVotingEligibleParticipants(participants);

      body = renderInShell(
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <Link
                href="/dev/preview/jogos"
                className="text-xs font-extrabold uppercase text-[var(--fn-sky-500)] hover:underline"
              >
                ← Voltar para Jogos
              </Link>
              <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
                {match.team_a_name} × {match.team_b_name}
              </h1>
              <p className="text-sm font-bold text-[var(--text-secondary)]">
                terça-feira, 15 de dezembro · {match.location}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="fn-badge fn-badge-green">✅ CONCLUÍDO</span>
              {isAdmin && (
                <DeleteMatchButton
                  teamId={data.team.id}
                  matchId={match.id}
                  matchStatus={match.status}
                />
              )}
            </div>
          </div>
          <SumulaEditor
            teamId={data.team.id}
            match={match}
            profiles={data.profiles}
            attendance={data.attendance}
            existingStats={matchStats}
            isManager={isManager}
          />
          <section id="votacao">
            <VotingPanel
              teamId={data.team.id}
              match={match}
              bagreEnabled={data.team.bagre_voting_enabled}
              isManager={isManager}
              currentUserId={data.userProfile.id}
              participants={votingParticipants}
              tallies={data.voteTallies}
              myVotes={data.myVotes}
            />
          </section>
        </div>
      );
      break;
    }
    case 'times':
      body = (
        <main className="mx-auto max-w-4xl px-4 py-6 sm:py-8">
          <header className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="fn-badge fn-badge-gold">⚽ FUTNALDOS HUB</span>
                <ThemeToggleButton compact className="sm:hidden" />
              </div>
              <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
                Fala, {data.userProfile.nickname}!
              </h1>
              <p className="text-sm font-bold text-[var(--text-secondary)]">
                Escolha sua pelada, crie um novo time ou entre com código de convite.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/dev/preview/perfil"
                className="fn-card fn-card-interactive flex min-w-0 flex-1 items-center gap-3 px-4 py-2.5 sm:flex-initial"
              >
                <AvatarSVG config={data.userProfile.avatar_config} size={42} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-display text-sm font-bold">
                    {data.userProfile.nickname}
                  </div>
                  <div className="text-xs font-extrabold text-[var(--fn-sky-500)]">
                    Editar Avatar &amp; Conta
                  </div>
                </div>
              </Link>
              <ThemeToggleButton compact className="hidden sm:flex" />
            </div>
          </header>
          <TeamsHubClient
            teams={data.userTeams.map((t, i) => ({
              team: t,
              role: i === 0 ? 'admin' : 'player',
            }))}
          />
        </main>
      );
      break;
    case 'perfil':
      body = (
        <main className="mx-auto max-w-2xl px-4 py-6 sm:py-8">
          <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <Link
                href="/dev/preview/times"
                className="text-xs font-extrabold uppercase text-[var(--fn-sky-500)] hover:underline"
              >
                ← Voltar para Meus Times
              </Link>
              <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Meu Perfil &amp; Avatar</h1>
              <p className="text-sm font-bold text-[var(--text-secondary)]">
                chefenaldo@futnaldos.app
              </p>
            </div>
            <ThemeToggleButton compact />
          </div>
          <div className="fn-card p-4 sm:p-6">
            <ProfileEditorForm profile={data.userProfile} />
          </div>
        </main>
      );
      break;
    case 'login':
      body = <AuthForm mode="login" />;
      break;
  }

  return (
    <>
      {showChrome && <PreviewToolbar activeScreen={activeScreen} />}
      {body}
    </>
  );
}
