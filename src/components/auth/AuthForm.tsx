'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { signInWithPassword, signUpWithPassword } from '@/app/actions/auth';
import { createClient } from '@/lib/supabase/client';
import { CrestSVG } from '@/components/ui/CrestSVG';
import { ThemeToggleButton } from '@/components/ui/ThemeToggleButton';
import { useToast } from '@/components/ui/ToastProvider';

interface AuthFormProps {
  mode: 'login' | 'signup';
  nextPath?: string;
}

export function AuthForm({ mode, nextPath }: AuthFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    startTransition(async () => {
      if (mode === 'login') {
        const res = await signInWithPassword({ email, password, next: nextPath });
        if (!res.ok) {
          setErrorMsg(res.error ?? 'Erro ao entrar');
          return;
        }
        toast('⚽ Bem-vindo de volta ao FutNaldos!', 'green');
        router.push(res.data?.redirectTo ?? '/times');
        router.refresh();
      } else {
        const res = await signUpWithPassword({
          displayName,
          email,
          password,
          next: nextPath,
        });
        if (!res.ok) {
          setErrorMsg(res.error ?? 'Erro ao criar conta');
          return;
        }
        if (res.data?.needsConfirmation) {
          setInfoMsg(
            'Quase lá! Confira seu e-mail e clique no link de confirmação para entrar em campo.'
          );
          toast('📧 Link de confirmação enviado!', 'sky');
        } else {
          toast('🎉 Conta criada! Agora monte seu personagem!', 'gold');
          router.push(res.data?.redirectTo ?? '/onboarding');
          router.refresh();
        }
      }
    });
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    const supabase = createClient();
    const origin = window.location.origin;
    if (nextPath && nextPath.startsWith('/')) {
      document.cookie = `futnaldos_next=${encodeURIComponent(nextPath)}; path=/; max-age=600; SameSite=Lax`;
    }
    const redirectTo = `${origin}/auth/callback`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });
    if (error) {
      setErrorMsg('Não foi possível iniciar o login com Google: ' + error.message);
    }
  };

  const nextQuery = nextPath ? `?next=${encodeURIComponent(nextPath)}` : '';

  return (
    <main className="relative mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-8 sm:py-10">
      <div className="absolute right-4 top-4">
        <ThemeToggleButton compact />
      </div>
      <div className="mb-6 flex flex-col items-center text-center">
        <CrestSVG size={72} />
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">FutNaldos</h1>
        <p className="mt-1 text-sm font-bold text-[var(--text-secondary)]">
          {mode === 'login'
            ? 'Bora pro racha! Entre na sua conta.'
            : 'Crie sua conta, monte sua cartinha e desafie a galera.'}
        </p>
      </div>

      <div className="fn-card p-5 sm:p-6">
        <button
          type="button"
          onClick={handleGoogleLogin}
          className="fn-btn fn-btn-outline mb-4 w-full"
        >
          <span className="text-lg">🌐</span>
          Continuar com Google
        </button>

        <div className="my-4 flex items-center gap-3">
          <div className="h-[2px] flex-1 bg-[var(--border-default)]" />
          <span className="text-xs font-extrabold uppercase text-[var(--text-muted)]">
            ou com e-mail
          </span>
          <div className="h-[2px] flex-1 bg-[var(--border-default)]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="mb-1.5 block text-xs font-extrabold uppercase text-[var(--text-secondary)]">
                Seu Nome
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ex: Victor Henrique"
                className="fn-input"
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-extrabold uppercase text-[var(--text-secondary)]">
              E-mail
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="craque@futnaldos.app"
              className="fn-input"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-extrabold uppercase text-[var(--text-secondary)]">
              Senha
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="fn-input"
            />
          </div>

          {errorMsg && (
            <div className="rounded-xl border-2 border-[var(--fn-coral-500)] bg-[var(--fn-coral-100)] p-3 text-xs font-extrabold text-[var(--fn-coral-text)]">
              ✕ {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="rounded-xl border-2 border-[var(--fn-sky-500)] bg-[var(--fn-sky-100)] p-3 text-xs font-extrabold text-[var(--fn-sky-text)]">
              ✓ {infoMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={isPending}
            className="fn-btn fn-btn-primary fn-btn-lg w-full"
          >
            {isPending
              ? 'Entrando em campo...'
              : mode === 'login'
              ? '⚽ Entrar'
              : '🚀 Criar Conta Grátis'}
          </button>
        </form>

        <div className="mt-5 text-center text-sm font-bold text-[var(--text-secondary)]">
          {mode === 'login' ? (
            <>
              Ainda não tem conta?{' '}
              <Link
                href={`/cadastro${nextQuery}`}
                className="font-extrabold text-[var(--fn-sky-500)] underline"
              >
                Cadastre-se agora
              </Link>
            </>
          ) : (
            <>
              Já tem conta?{' '}
              <Link
                href={`/login${nextQuery}`}
                className="font-extrabold text-[var(--fn-sky-500)] underline"
              >
                Fazer login
              </Link>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
