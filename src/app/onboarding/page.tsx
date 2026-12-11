import { redirect } from 'next/navigation';
import { ProfileEditorForm } from '@/components/profile/ProfileEditorForm';
import { SetupRequiredScreen } from '@/components/ui/SetupRequiredScreen';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { createClient } from '@/lib/supabase/server';
import type { Profile } from '@/types/database';

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  if (!isSupabaseConfigured()) return <SetupRequiredScreen />;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (!profile) redirect('/login');

  const params = await searchParams;
  const nextPath = params.next && params.next.startsWith('/') ? params.next : '/times';

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6 text-center">
        <span className="fn-badge fn-badge-gold">🎮 CRIE SUA CARTINHA</span>
        <h1 className="mt-2 text-3xl font-bold">Bem-vindo ao FutNaldos!</h1>
        <p className="mt-1 text-sm font-bold text-[var(--text-secondary)]">
          Escolha seu apelido, posição em campo e personalize seu avatar antes de entrar na pelada.
        </p>
      </div>

      <div className="fn-card p-6">
        <ProfileEditorForm
          profile={profile as Profile}
          redirectAfterSave={nextPath}
          submitLabel="🚀 Entrar em Campo!"
        />
      </div>
    </main>
  );
}
