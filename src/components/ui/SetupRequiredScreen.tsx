import { CrestSVG } from './CrestSVG';

export function SetupRequiredScreen() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center p-6">
      <div className="fn-card w-full p-8">
        <div className="mb-5 flex items-center gap-3">
          <CrestSVG size={56} />
          <div>
            <span className="fn-badge fn-badge-gold">⚡ QUASE LÁ</span>
            <h1 className="mt-1 text-3xl font-bold">Configure o Supabase do FutNaldos</h1>
          </div>
        </div>

        <p className="mb-5 text-sm font-bold text-[var(--text-secondary)]">
          O aplicativo já está 100% pronto! Para ligar autenticação (Email + Google) e o banco PostgreSQL com RLS, faça estes 2 passos rápidos:
        </p>

        <ol className="space-y-4 text-sm font-bold">
          <li className="rounded-2xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)] p-4">
            <div className="font-display text-base text-[var(--fn-green-text)]">
              1. Crie seu projeto gratuito no Supabase e rode o SQL
            </div>
            <p className="mt-1 text-[var(--text-secondary)]">
              No painel do Supabase, abra <strong>SQL Editor</strong> e execute o arquivo{' '}
              <code className="font-mono rounded bg-[var(--bg-surface)] px-1.5 py-0.5">
                supabase/migrations/0001_initial_schema.sql
              </code>
              .
            </p>
          </li>

          <li className="rounded-2xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)] p-4">
            <div className="font-display text-base text-[var(--fn-sky-text)]">
              2. Crie o arquivo <code className="font-mono">.env.local</code> na raiz
            </div>
            <p className="mt-1 text-[var(--text-secondary)]">
              Copie <code className="font-mono">.env.example</code> para{' '}
              <code className="font-mono">.env.local</code>, cole{' '}
              <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> e{' '}
              <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> e reinicie o servidor (<code className="font-mono">npm run dev</code>).
            </p>
          </li>
        </ol>
      </div>
    </main>
  );
}
