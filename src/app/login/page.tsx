import { AuthForm } from '@/components/auth/AuthForm';
import { SetupRequiredScreen } from '@/components/ui/SetupRequiredScreen';
import { isSupabaseConfigured } from '@/lib/supabase/env';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  if (!isSupabaseConfigured()) {
    return <SetupRequiredScreen />;
  }
  const params = await searchParams;
  return <AuthForm mode="login" nextPath={params.next} />;
}
