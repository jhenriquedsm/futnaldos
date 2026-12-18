'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { setAttendanceAction } from '@/app/actions/matches';
import { useToast } from '@/components/ui/ToastProvider';
import type { AttendanceStatus } from '@/types/database';

interface AttendanceWidgetProps {
  teamId: string;
  matchId: string;
  myMemberId: string;
  currentStatus: AttendanceStatus | null;
}

export function AttendanceWidget({
  teamId,
  matchId,
  myMemberId,
  currentStatus,
}: AttendanceWidgetProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  const handleSelect = (status: AttendanceStatus) => {
    startTransition(async () => {
      const res = await setAttendanceAction({
        teamId,
        matchId,
        memberId: myMemberId,
        status,
      });
      if (!res.ok) {
        toast(res.error ?? 'Erro ao atualizar presença', 'coral');
        return;
      }
      const msgs: Record<AttendanceStatus, string> = {
        yes: '⚽ Bora pro racha! Presença confirmada!',
        maybe: '🤔 Beleza, avisa antes do jogo!',
        no: '😢 Marcado como ausente desta vez.',
      };
      toast(msgs[status], status === 'yes' ? 'green' : status === 'maybe' ? 'gold' : 'coral');
      router.refresh();
    });
  };

  return (
    <div className="grid w-full grid-cols-3 gap-1.5 rounded-2xl border-2 border-white/30 bg-black/20 p-1.5 sm:inline-flex sm:w-auto">
      <button
        type="button"
        disabled={isPending}
        onClick={() => handleSelect('yes')}
        className={`flex min-h-[40px] items-center justify-center rounded-xl px-2.5 py-2 font-display text-xs font-bold transition-all sm:px-3.5 ${
          currentStatus === 'yes'
            ? 'bg-[var(--fn-gold-500)] text-[#3a2500] shadow-[0_2px_0_var(--fn-gold-600)]'
            : 'bg-white/15 text-white hover:bg-white/25'
        }`}
      >
        ✓ Vou!
      </button>
      <button
        type="button"
        disabled={isPending}
        onClick={() => handleSelect('maybe')}
        className={`flex min-h-[40px] items-center justify-center rounded-xl px-2.5 py-2 font-display text-xs font-bold transition-all sm:px-3.5 ${
          currentStatus === 'maybe'
            ? 'bg-[var(--fn-sky-500)] text-white shadow-[0_2px_0_var(--fn-sky-600)]'
            : 'bg-white/15 text-white hover:bg-white/25'
        }`}
      >
        ? Dúvida
      </button>
      <button
        type="button"
        disabled={isPending}
        onClick={() => handleSelect('no')}
        className={`flex min-h-[40px] items-center justify-center rounded-xl px-2.5 py-2 font-display text-xs font-bold transition-all sm:px-3.5 ${
          currentStatus === 'no'
            ? 'bg-[var(--fn-coral-500)] text-white shadow-[0_2px_0_var(--fn-coral-600)]'
            : 'bg-white/15 text-white hover:bg-white/25'
        }`}
      >
        ✕ Não vou
      </button>
    </div>
  );
}
