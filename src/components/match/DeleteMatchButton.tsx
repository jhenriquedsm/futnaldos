'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { deleteMatchAction } from '@/app/actions/matches';
import { useToast } from '@/components/ui/ToastProvider';
import type { MatchStatus } from '@/types/database';

interface DeleteMatchButtonProps {
  teamId: string;
  matchId: string;
  matchStatus: MatchStatus;
  redirectTo?: string;
  compact?: boolean;
}

export function DeleteMatchButton({
  teamId,
  matchId,
  matchStatus,
  redirectTo,
  compact = false,
}: DeleteMatchButtonProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [confirming, setConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleConfirmDelete = () => {
    startTransition(async () => {
      const res = await deleteMatchAction({ teamId, matchId });
      if (!res.ok) {
        toast(res.error ?? 'Erro ao excluir partida', 'coral');
        return;
      }
      setConfirming(false);
      toast('🗑️ Partida excluída com sucesso!', 'sky');
      if (redirectTo) {
        router.push(redirectTo);
      }
      router.refresh();
    });
  };

  if (!confirming) {
    return (
      <button
        type="button"
        disabled={isPending}
        onClick={() => setConfirming(true)}
        className="fn-btn fn-btn-coral fn-btn-sm"
      >
        {compact ? '🗑️ Excluir' : '🗑️ Excluir Jogo'}
      </button>
    );
  }

  return (
    <div className="flex max-w-full flex-wrap items-center gap-2 rounded-2xl border-2 border-[var(--fn-coral-500)] bg-[var(--fn-coral-100)] px-3 py-2">
      <span className="text-xs font-extrabold text-[var(--fn-coral-text)]">
        {matchStatus === 'completed'
          ? 'Excluir partida concluída? Gols, XP e votos serão removidos.'
          : 'Excluir partida?'}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={isPending}
          onClick={handleConfirmDelete}
          className="fn-btn fn-btn-coral fn-btn-sm !px-2.5 !py-1 !text-xs"
        >
          {isPending ? 'Excluindo...' : 'Sim, excluir'}
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() => setConfirming(false)}
          className="fn-btn fn-btn-outline fn-btn-sm !px-2.5 !py-1 !text-xs"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}
