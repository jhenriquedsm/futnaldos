import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/env';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const cookieStore = await cookies();
  const cookieNext = cookieStore.get('futnaldos_next')?.value;
  const rawNext =
    searchParams.get('next') ??
    (cookieNext ? decodeURIComponent(cookieNext) : '/times');

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(`${origin}/`);
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      let targetPath = rawNext.startsWith('/') ? rawNext : '/times';

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('onboarding_completed')
          .eq('id', user.id)
          .single();

        if (profile && !profile.onboarding_completed && targetPath === '/times') {
          targetPath = '/onboarding';
        }
      }

      const response = NextResponse.redirect(`${origin}${targetPath}`);
      if (cookieNext) {
        response.cookies.delete('futnaldos_next');
      }
      return response;
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback`);
}
