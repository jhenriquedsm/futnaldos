import Link from 'next/link';
import { CrestSVG } from '@/components/ui/CrestSVG';
import { SetupRequiredScreen } from '@/components/ui/SetupRequiredScreen';
import { ThemeToggleButton } from '@/components/ui/ThemeToggleButton';
import { JoinInviteButton } from '@/components/teams/JoinInviteButton';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { createClient } from '@/lib/supabase/server';
import type { CrestConfig } from '@/types/database';

interface TeamPreviewRow {
  id: string;
  name: string;
  crest_config: CrestConfig;
  schedule_label: string;
  invite_code: string;
  member_count: number;
}

export default async function InvitePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  if (!isSupabaseConfigured()) return <SetupRequiredScreen />;

  const { code } = await params;
  const normalizedCode = decodeURIComponent(code).toUpperCase();
  const supabase = await createClient();

  const { data: previewRows } = await supabase.rpc('get_team_preview_by_code', {
    p_code: normalizedCode,
  });
  const preview = (previewRows as TeamPreviewRow[] | null)?.[0] ?? null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!preview) {
    return (
      <main className="relative mx-auto flex min-h-screen max-w-md flex-col items-center justify-center p-4 text-center sm:p-6">
        <div className="absolute right-4 top-4">
          <ThemeToggleButton compact />
        </div>
        <div className="fn-card w-full p-6 sm:p-8">
          <div className="text-5xl">🔍</div>
          <h1 className="mt-3 text-2xl font-bold">Convite não encontrado</h1>
          <p className="mt-2 text-sm font-bold text-[var(--text-secondary)]">
            O código <code className="font-mono">{normalizedCode}</code> não corresponde a nenhuma pelada ativa. Confira com o Admin do seu grupo!
          </p>
          <Link href="/times" className="fn-btn fn-btn-sky mt-6 w-full">
            Voltar para o FutNaldos
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="relative mx-auto flex min-h-screen max-w-md flex-col items-center justify-center p-4 sm:p-6">
      <div className="absolute right-4 top-4">
        <ThemeToggleButton compact />
      </div>
      <div className="fn-card w-full p-5 text-center sm:p-7">
        <span className="fn-badge fn-badge-green">📲 CONVITE DE PELADA</span>
        <div className="mt-4 flex justify-center">
          <CrestSVG config={preview.crest_config} size={84} />
        </div>
        <h1 className="mt-3 text-2xl font-bold sm:text-3xl">{preview.name}</h1>
        <p className="mt-1 text-sm font-bold text-[var(--text-secondary)]">
          {preview.schedule_label} · {preview.member_count} jogadores ativos
        </p>
        <div className="my-5 rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] p-3 font-mono text-sm font-bold">
          CÓDIGO: {preview.invite_code}
        </div>

        {user ? (
          <JoinInviteButton code={preview.invite_code} />
        ) : (
          <div className="space-y-3">
            <Link
              href={`/cadastro?next=${encodeURIComponent(`/j/${preview.invite_code}`)}`}
              className="fn-btn fn-btn-primary fn-btn-lg w-full"
            >
              🚀 Criar Conta e Entrar
            </Link>
            <Link
              href={`/login?next=${encodeURIComponent(`/j/${preview.invite_code}`)}`}
              className="fn-btn fn-btn-outline w-full"
            >
              Já tenho conta · Fazer Login
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
