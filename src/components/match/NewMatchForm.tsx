'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { createMatchAction } from '@/app/actions/matches';
import { useToast } from '@/components/ui/ToastProvider';
import type { MatchMode } from '@/types/database';

export function NewMatchForm({
  teamId,
  teamName,
}: {
  teamId: string;
  teamName: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  const defaultDate = new Date();
  defaultDate.setHours(20, 0, 0, 0);
  const isoLocal = new Date(
    defaultDate.getTime() - defaultDate.getTimezoneOffset() * 60000
  )
    .toISOString()
    .slice(0, 16);

  const [mode, setMode] = useState<MatchMode>('racha');
  const [playedAt, setPlayedAt] = useState(isoLocal);
  const [location, setLocation] = useState('');
  const [teamAName, setTeamAName] = useState('Time Coletes');
  const [teamBName, setTeamBName] = useState('Sem Colete');

  const handleMode = (next: MatchMode) => {
    setMode(next);
    if (next === 'racha') {
      setTeamAName('Time Coletes');
      setTeamBName('Sem Colete');
    } else {
      setTeamAName(teamName);
      setTeamBName('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await createMatchAction({
        teamId,
        mode,
        playedAt,
        location,
        teamAName: teamAName || 'Time A',
        teamBName: teamBName || 'Adversário',
      });
      if (!res.ok || !res.data) {
        toast(res.error ?? 'Erro ao agendar partida', 'coral');
        return;
      }
      toast('⚽ Partida criada! Agora marque presença ou lance a súmula!', 'green');
      router.push(`/t/${teamId}/jogos/${res.data.matchId}`);
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="fn-card space-y-5 p-4 sm:p-6">
      <div>
        <div className="mb-2 text-xs font-extrabold uppercase text-[var(--text-secondary)]">
          Tipo de Partida (Pelada Híbrida)
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleMode('racha')}
            className={`fn-chip ${mode === 'racha' ? 'active' : ''}`}
          >
            👕 Racha Interno (Time A vs B)
          </button>
          <button
            type="button"
            onClick={() => handleMode('adversario')}
            className={`fn-chip ${mode === 'adversario' ? 'active' : ''}`}
          >
            🏟️ Contra Adversário Externo
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-extrabold uppercase text-[var(--text-secondary)]">
            {mode === 'racha' ? 'Nome do Lado A' : 'Nosso Time'}
          </label>
          <input
            type="text"
            required
            value={teamAName}
            onChange={(e) => setTeamAName(e.target.value)}
            className="fn-input"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-extrabold uppercase text-[var(--text-secondary)]">
            {mode === 'racha' ? 'Nome do Lado B' : 'Nome do Adversário'}
          </label>
          <input
            type="text"
            required
            value={teamBName}
            onChange={(e) => setTeamBName(e.target.value)}
            placeholder={mode === 'racha' ? 'Sem Colete' : 'Ex: Unidos da Vila'}
            className="fn-input"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-extrabold uppercase text-[var(--text-secondary)]">
            Data e Horário
          </label>
          <input
            type="datetime-local"
            required
            value={playedAt}
            onChange={(e) => setPlayedAt(e.target.value)}
            className="fn-input"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-extrabold uppercase text-[var(--text-secondary)]">
            Local / Quadra (Opcional)
          </label>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Ex: Arena Society Sul"
            className="fn-input"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="fn-btn fn-btn-primary fn-btn-lg w-full sm:w-auto"
      >
        {isPending ? 'Criando partida...' : '⚽ Criar Partida & Abrir Lista/Súmula'}
      </button>
    </form>
  );
}
