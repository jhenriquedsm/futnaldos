import { AuthForm } from '@/components/auth/AuthForm';
import { SetupRequiredScreen } from '@/components/ui/SetupRequiredScreen';
import { isSupabaseConfigured } from '@/lib/supabase/env';

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  if (!isSupabaseConfigured()) {
    return <SetupRequiredScreen />;
  }
  const params = await searchParams;
  return <AuthForm mode="signup" nextPath={params.next} />;
}
