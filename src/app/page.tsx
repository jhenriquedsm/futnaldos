import { redirect } from 'next/navigation';
import { SetupRequiredScreen } from '@/components/ui/SetupRequiredScreen';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { createClient } from '@/lib/supabase/server';

export default async function HomePage() {
  if (!isSupabaseConfigured()) {
    return <SetupRequiredScreen />;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('onboarding_completed')
    .eq('id', user.id)
    .single();

  if (profile && !profile.onboarding_completed) {
    redirect('/onboarding');
  }

  const { data: memberships } = await supabase
    .from('team_members')
    .select('team_id')
    .eq('user_id', user.id)
    .is('left_at', null)
    .order('joined_at', { ascending: false })
    .limit(1);

  if (memberships && memberships.length > 0) {
    redirect(`/t/${memberships[0].team_id}`);
  }

  redirect('/times');
}
