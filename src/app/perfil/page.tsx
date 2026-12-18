import Link from 'next/link';
import { redirect } from 'next/navigation';
import { signOutAction } from '@/app/actions/auth';
import { ProfileEditorForm } from '@/components/profile/ProfileEditorForm';
import { SetupRequiredScreen } from '@/components/ui/SetupRequiredScreen';
import { ThemeToggleButton } from '@/components/ui/ThemeToggleButton';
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
    <main className="mx-auto max-w-2xl px-4 py-6 sm:py-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link
            href="/times"
            className="text-xs font-extrabold uppercase text-[var(--fn-sky-500)] hover:underline"
          >
            ← Voltar para Meus Times
          </Link>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Meu Perfil &amp; Avatar</h1>
          <p className="truncate text-sm font-bold text-[var(--text-secondary)]">{user.email}</p>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggleButton compact />
          <form action={signOutAction}>
            <button type="submit" className="fn-btn fn-btn-coral fn-btn-sm">
              Sair da Conta
            </button>
          </form>
        </div>
      </div>

      <div className="fn-card p-4 sm:p-6">
        <ProfileEditorForm profile={profile as Profile} />
      </div>
    </main>
  );
}
