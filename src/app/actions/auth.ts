'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

export interface ActionResult<T = void> {
  ok: boolean;
  error?: string;
  data?: T;
}

const loginSchema = z.object({
  email: z.string().email('Digite um e-mail válido'),
  password: z.string().min(6, 'A senha precisa ter pelo menos 6 caracteres'),
  next: z.string().optional(),
});

const signUpSchema = z.object({
  displayName: z.string().min(2, 'Digite seu nome (mínimo 2 letras)'),
  email: z.string().email('Digite um e-mail válido'),
  password: z.string().min(6, 'A senha precisa ter pelo menos 6 caracteres'),
  next: z.string().optional(),
});

export async function signInWithPassword(input: {
  email: string;
  password: string;
  next?: string;
}): Promise<ActionResult<{ redirectTo: string }>> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos' };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { ok: false, error: 'E-mail ou senha incorretos. Tenta de novo!' };
  }

  const safeNext =
    parsed.data.next && parsed.data.next.startsWith('/') ? parsed.data.next : '/times';
  return { ok: true, data: { redirectTo: safeNext } };
}

export async function signUpWithPassword(input: {
  displayName: string;
  email: string;
  password: string;
  next?: string;
}): Promise<ActionResult<{ needsConfirmation: boolean; redirectTo: string }>> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos' };
  }

  const supabase = await createClient();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const nextPath =
    parsed.data.next && parsed.data.next.startsWith('/') ? parsed.data.next : '/onboarding';

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.displayName },
      emailRedirectTo: `${siteUrl}/auth/callback?next=${encodeURIComponent(nextPath)}`,
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return {
    ok: true,
    data: {
      needsConfirmation: !data.session,
      redirectTo: nextPath,
    },
  };
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}
