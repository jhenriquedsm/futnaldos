'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { joinTeamByCodeAction } from '@/app/actions/teams';
import { useToast } from '@/components/ui/ToastProvider';

export function JoinInviteButton({ code }: { code: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  const handleJoin = () => {
    startTransition(async () => {
      const res = await joinTeamByCodeAction(code);
      if (!res.ok || !res.data) {
        toast(res.error ?? 'Não foi possível entrar no time', 'coral');
        return;
      }
      toast('🎉 Você entrou na pelada! Bora pro jogo!', 'green');
      router.push(`/t/${res.data.teamId}`);
      router.refresh();
    });
  };

  return (
    <button
      type="button"
      onClick={handleJoin}
      disabled={isPending}
      className="fn-btn fn-btn-primary fn-btn-lg w-full"
    >
      {isPending ? 'Entrando no time...' : '⚽ Entrar na Pelada Agora'}
    </button>
  );
}
