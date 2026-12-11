import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SetupRequiredScreen } from '@/components/ui/SetupRequiredScreen';
import { TeamsHubClient } from '@/components/teams/TeamsHubClient';
import { AvatarSVG } from '@/components/ui/AvatarSVG';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { createClient } from '@/lib/supabase/server';
import type { Profile, Team, TeamRole } from '@/types/database';

export default async function TeamsPage() {
  if (!isSupabaseConfigured()) return <SetupRequiredScreen />;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const [{ data: profile }, { data: memberships }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase
      .from('team_members')
      .select('role, team:teams(*)')
      .eq('user_id', user.id)
      .is('left_at', null)
      .order('joined_at', { ascending: false }),
  ]);

  if (profile && !(profile as Profile).onboarding_completed) {
    redirect('/onboarding');
  }

  const teams = (memberships ?? [])
    .filter((m) => Boolean(m.team))
    .map((m) => ({
      role: m.role as TeamRole,
      team: (Array.isArray(m.team) ? m.team[0] : m.team) as Team,
    }));

  const typedProfile = profile as Profile | null;

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="fn-badge fn-badge-gold">⚽ FUTNALDOS HUB</span>
          <h1 className="mt-1 text-3xl font-bold">
            Fala, {typedProfile?.nickname ?? 'Craque'}!
          </h1>
          <p className="text-sm font-bold text-[var(--text-secondary)]">
            Escolha sua pelada, crie um novo time ou entre com código de convite.
          </p>
        </div>

        <Link
          href="/perfil"
          className="fn-card fn-card-interactive flex items-center gap-3 px-4 py-2.5"
        >
          <AvatarSVG config={typedProfile?.avatar_config} size={42} />
          <div>
            <div className="font-display text-sm font-bold">
              {typedProfile?.nickname ?? 'Meu Perfil'}
            </div>
            <div className="text-xs font-extrabold text-[var(--fn-sky-500)]">
              Editar Avatar &amp; Conta
            </div>
          </div>
        </Link>
      </header>

      <TeamsHubClient teams={teams} />
    </main>
  );
}
