import Link from 'next/link';
import { redirect } from 'next/navigation';
import { signOutAction } from '@/app/actions/auth';
import { ProfileEditorForm } from '@/components/profile/ProfileEditorForm';
import { SetupRequiredScreen } from '@/components/ui/SetupRequiredScreen';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { createClient } from '@/lib/supabase/server';
import type { Profile } from '@/types/database';

export default async function ProfilePage() {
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

  if (!profile) redirect('/onboarding');

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/times"
            className="text-xs font-extrabold uppercase text-[var(--fn-sky-500)] hover:underline"
          >
            ← Voltar para Meus Times
          </Link>
          <h1 className="mt-1 text-3xl font-bold">Meu Perfil &amp; Avatar</h1>
          <p className="text-sm font-bold text-[var(--text-secondary)]">{user.email}</p>
        </div>

        <form action={signOutAction}>
          <button type="submit" className="fn-btn fn-btn-coral fn-btn-sm">
            Sair da Conta
          </button>
        </form>
      </div>

      <div className="fn-card p-6">
        <ProfileEditorForm profile={profile as Profile} />
      </div>
    </main>
  );
}
