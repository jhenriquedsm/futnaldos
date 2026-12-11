import { AppShell } from '@/components/layout/AppShell';
import { SetupRequiredScreen } from '@/components/ui/SetupRequiredScreen';
import { loadTeamContext } from '@/lib/data/team-queries';
import { isSupabaseConfigured } from '@/lib/supabase/env';

export default async function TeamLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ teamId: string }>;
}) {
  if (!isSupabaseConfigured()) return <SetupRequiredScreen />;
  const { teamId } = await params;
  const ctx = await loadTeamContext(teamId);

  return (
    <AppShell
      currentTeam={ctx.team}
      userTeams={ctx.userTeams}
      myRole={ctx.myMember.member.role}
      myLevel={ctx.myMember.level}
      myStreak={ctx.myMember.currentStreak}
      myXpIntoLevel={ctx.myMember.xpIntoLevel}
      myXpForNextLevel={ctx.myMember.xpForNextLevel}
    >
      {children}
    </AppShell>
  );
}
