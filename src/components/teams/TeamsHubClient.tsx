'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { createTeamAction, joinTeamByCodeAction } from '@/app/actions/teams';
import { CrestSVG } from '@/components/ui/CrestSVG';
import { useToast } from '@/components/ui/ToastProvider';
import type { CrestConfig, Team, TeamRole } from '@/types/database';

const CREST_COLORS = ['#58CC02', '#1CB0F6', '#A855F7', '#FF4B4B', '#FFC800', '#FF9600'];
const CREST_ICONS = ['⚽', '⚡', '👑', '🔥', '🦅', '🦁'];

interface TeamWithRole {
  team: Team;
  role: TeamRole;
}

export function TeamsHubClient({ teams }: { teams: TeamWithRole[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  const [showCreate, setShowCreate] = useState(teams.length === 0);
  const [name, setName] = useState('');
  const [scheduleLabel, setScheduleLabel] = useState('Toda Quarta · 20:00');
  const [bagreEnabled, setBagreEnabled] = useState(true);
  const [crest, setCrest] = useState<CrestConfig>({
    primary: '#58CC02',
    accent: '#FFC800',
    icon: '⚽',
  });
  const [inviteCode, setInviteCode] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await createTeamAction({
        name,
        scheduleLabel,
        bagreVotingEnabled: bagreEnabled,
        crestConfig: crest,
      });
      if (!res.ok || !res.data) {
        toast(res.error ?? 'Erro ao criar time', 'coral');
        return;
      }
      toast('🎉 Pelada criada! Agora convide a galera no Zap!', 'green');
      router.push(`/t/${res.data.teamId}`);
      router.refresh();
    });
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await joinTeamByCodeAction(inviteCode);
      if (!res.ok || !res.data) {
        toast(res.error ?? 'Código não encontrado', 'coral');
        return;
      }
      toast('⚽ Você entrou no time!', 'green');
      router.push(`/t/${res.data.teamId}`);
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      {/* LISTA DE TIMES */}
      {teams.length > 0 && (
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold">Suas Peladas ({teams.length})</h2>
            <button
              type="button"
              onClick={() => setShowCreate((v) => !v)}
              className="fn-btn fn-btn-primary fn-btn-sm"
            >
              {showCreate ? 'Fechar Formulário' : '+ Nova Pelada'}
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {teams.map(({ team, role }) => (
              <Link
                key={team.id}
                href={`/t/${team.id}`}
                className="fn-card fn-card-interactive flex min-w-0 items-center gap-3.5 p-4 sm:gap-4 sm:p-5"
              >
                <CrestSVG config={team.crest_config} size={58} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate text-lg font-bold">{team.name}</h3>
                  </div>
                  <p className="text-xs font-bold text-[var(--text-secondary)]">
                    {team.schedule_label}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span className="fn-badge fn-badge-neutral font-mono !text-[11px]">
                      {team.invite_code}
                    </span>
                    <span
                      className={`fn-badge !text-[11px] ${
                        role === 'admin'
                          ? 'fn-badge-purple'
                          : role === 'captain'
                          ? 'fn-badge-gold'
                          : 'fn-badge-green'
                      }`}
                    >
                      {role === 'admin' ? '🛡️ Admin' : role === 'captain' ? '⭐ Capitão' : '⚽ Jogador'}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ENTRAR COM CÓDIGO */}
      <section className="fn-card p-5">
        <h2 className="text-lg font-bold">📲 Entrar com Código de Convite</h2>
        <p className="mt-0.5 text-xs font-bold text-[var(--text-secondary)]">
          Recebeu um código tipo <code className="font-mono">FUT-9482</code> no WhatsApp? Cole aqui:
        </p>
        <form onSubmit={handleJoin} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            required
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
            placeholder="Ex: FUT-9482"
            className="fn-input font-mono uppercase sm:max-w-xs"
          />
          <button type="submit" disabled={isPending} className="fn-btn fn-btn-sky">
            Entrar na Pelada
          </button>
        </form>
      </section>

      {/* CRIAR NOVO TIME */}
      {showCreate && (
        <section className="fn-card p-4 sm:p-6">
          <span className="fn-badge fn-badge-green">🛡️ NOVO GRUPO / TIME</span>
          <h2 className="mt-2 text-2xl font-bold">Criar Sua Pelada no FutNaldos</h2>
          <p className="mt-1 text-sm font-bold text-[var(--text-secondary)]">
            Você vira Admin automaticamente e já ganha um link de convite pronto pro WhatsApp.
          </p>

          <form onSubmit={handleCreate} className="mt-5 space-y-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="flex flex-col items-center rounded-2xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)] p-4">
                <CrestSVG config={crest} size={76} />
                <span className="mt-1 text-xs font-extrabold text-[var(--text-muted)]">
                  Escudo
                </span>
              </div>

              <div className="flex-1 space-y-3">
                <div>
                  <div className="mb-1 text-xs font-extrabold uppercase text-[var(--text-secondary)]">
                    Cor do Escudo
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {CREST_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setCrest((c) => ({ ...c, primary: hex }))}
                        className={`h-8 w-8 rounded-xl border-2 ${
                          crest.primary === hex
                            ? 'scale-110 border-[var(--text-primary)]'
                            : 'border-[var(--border-strong)]'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1 text-xs font-extrabold uppercase text-[var(--text-secondary)]">
                    Símbolo
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {CREST_ICONS.map((ic) => (
                      <button
                        key={ic}
                        type="button"
                        onClick={() => setCrest((c) => ({ ...c, icon: ic }))}
                        className={`fn-chip ${crest.icon === ic ? 'active' : ''}`}
                      >
                        {ic}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-extrabold uppercase text-[var(--text-secondary)]">
                  Nome da Pelada / Time
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: FutNaldos de Quarta"
                  className="fn-input"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-extrabold uppercase text-[var(--text-secondary)]">
                  Dia &amp; Horário Padrão
                </label>
                <input
                  type="text"
                  required
                  value={scheduleLabel}
                  onChange={(e) => setScheduleLabel(e.target.value)}
                  placeholder="Toda Quarta · 20:00"
                  className="fn-input"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)] p-3.5">
              <input
                type="checkbox"
                checked={bagreEnabled}
                onChange={(e) => setBagreEnabled(e.target.checked)}
                className="h-5 w-5 accent-[var(--fn-green-500)]"
              />
              <div>
                <div className="font-display text-sm font-bold">
                  🐟 Ativar votação de &quot;Bagre / Bola Murcha&quot;
                </div>
                <div className="text-xs font-bold text-[var(--text-secondary)]">
                  Modo resenha pós-jogo com voto 100% anônimo entre a galera.
                </div>
              </div>
            </label>

            <button
              type="submit"
              disabled={isPending}
              className="fn-btn fn-btn-primary fn-btn-lg w-full sm:w-auto"
            >
              {isPending ? 'Criando pelada...' : '🚀 Criar Time & Gerar Convite'}
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
