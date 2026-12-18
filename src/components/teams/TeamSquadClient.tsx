'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import {
  addGuestMemberAction,
  removeOrLeaveMemberAction,
  toggleBagreVotingAction,
  updateMemberRoleAction,
} from '@/app/actions/teams';
import { PlayerCard } from '@/components/gamification/PlayerCard';
import { AchievementsGrid } from '@/components/gamification/AchievementsGrid';
import { H2HCompare } from '@/components/gamification/H2HCompare';
import { useToast } from '@/components/ui/ToastProvider';
import type { ComputedMemberProfile } from '@/lib/domain/compute-team-state';
import type {
  MatchPlayerStatRow,
  MatchRow,
  PlayerPosition,
  Team,
  TeamRole,
} from '@/types/database';

interface TeamSquadClientProps {
  team: Team;
  myMember: ComputedMemberProfile;
  profiles: ComputedMemberProfile[];
  matches: MatchRow[];
  stats: MatchPlayerStatRow[];
}

export function TeamSquadClient({
  team,
  myMember,
  profiles,
  matches,
  stats,
}: TeamSquadClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  const isAdmin = myMember.member.role === 'admin';
  const isManager = isAdmin || myMember.member.role === 'captain';

  const activeRegular = profiles
    .filter((p) => p.member.isActive && !p.member.isGuest)
    .sort((a, b) => b.overall - a.overall);
  const activeGuests = profiles.filter((p) => p.member.isActive && p.member.isGuest);

  const [selectedProfileId, setSelectedProfileId] = useState(myMember.member.id);
  const selectedProfile =
    profiles.find((p) => p.member.id === selectedProfileId) ?? myMember;

  const [guestName, setGuestName] = useState('');
  const [guestPosition, setGuestPosition] = useState<PlayerPosition>('CORINGA');

  const copyInviteLink = () => {
    const url = `${window.location.origin}/j/${team.invite_code}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    toast('📲 Link de convite copiado! Agora é só mandar no grupo do Zap!', 'green');
  };

  const handleAddGuest = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await addGuestMemberAction({
        teamId: team.id,
        guestName,
        guestPosition,
      });
      if (!res.ok) {
        toast(res.error ?? 'Erro ao adicionar avulso', 'coral');
        return;
      }
      setGuestName('');
      toast(`⚡ Avulso ${guestName} adicionado à pelada!`, 'sky');
      router.refresh();
    });
  };

  const handleRoleChange = (memberId: string, role: TeamRole) => {
    startTransition(async () => {
      const res = await updateMemberRoleAction({ teamId: team.id, memberId, role });
      if (!res.ok) toast(res.error ?? 'Erro ao atualizar papel', 'coral');
      else {
        toast('🛡️ Papel atualizado!', 'green');
        router.refresh();
      }
    });
  };

  const handleRemoveOrLeave = (memberId: string, isSelf: boolean) => {
    startTransition(async () => {
      const res = await removeOrLeaveMemberAction({ teamId: team.id, memberId });
      if (!res.ok) {
        toast(res.error ?? 'Não foi possível concluir', 'coral');
        return;
      }
      toast(
        isSelf
          ? '👋 Você saiu do time (seu histórico continua salvo).'
          : 'Membro desativado (histórico de jogos preservado).',
        'sky'
      );
      if (isSelf) router.push('/times');
      router.refresh();
    });
  };

  const handleToggleBagre = () => {
    startTransition(async () => {
      const res = await toggleBagreVotingAction({
        teamId: team.id,
        enabled: !team.bagre_voting_enabled,
      });
      if (!res.ok) toast(res.error ?? 'Erro ao salvar configuração', 'coral');
      else {
        toast(
          !team.bagre_voting_enabled
            ? '🐟 Votação de Bagre ativada!'
            : '🧘 Votação de Bagre desativada.',
          'gold'
        );
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* CONVITE WHATSAPP + CONFIG ADMIN */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="fn-card min-w-0 border-[var(--fn-green-500)] bg-[var(--fn-green-100)] p-4 sm:p-5">
          <div className="text-xs font-black uppercase text-[var(--fn-green-text)]">
            📲 Convidar Amigos no WhatsApp
          </div>
          <h3 className="mt-1 truncate text-xl font-bold">{team.name}</h3>
          <p className="mt-1 text-xs font-bold text-[var(--text-secondary)]">
            Envie o link ou o código abaixo. Quem entrar já aparece no elenco e nas votações!
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <code className="font-mono rounded-xl border-2 border-[var(--fn-green-500)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-bold">
              {team.invite_code}
            </code>
            <button
              type="button"
              onClick={copyInviteLink}
              className="fn-btn fn-btn-primary fn-btn-sm flex-1 sm:flex-initial"
            >
              📋 Copiar Link de Convite
            </button>
          </div>
        </div>

        {/* ADICIONAR JOGADOR AVULSO */}
        {isManager && (
          <div className="fn-card min-w-0 p-4 sm:p-5">
            <div className="text-xs font-black uppercase text-[var(--fn-sky-text)]">
              ⚡ Jogador Avulso (Sem Conta)
            </div>
            <p className="mt-1 text-xs font-bold text-[var(--text-secondary)]">
              Veio um amigo de última hora? Cadastre aqui para lançar na súmula e no sorteio!
            </p>
            <form onSubmit={handleAddGuest} className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              <input
                type="text"
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Nome do convidado"
                className="fn-input col-span-2 !py-2 sm:!w-auto sm:flex-1 sm:!text-sm"
              />
              <select
                value={guestPosition}
                onChange={(e) => setGuestPosition(e.target.value as PlayerPosition)}
                className="fn-input !py-2 sm:!w-auto sm:!text-sm"
              >
                <option value="CORINGA">CORINGA</option>
                <option value="ATA">ATA</option>
                <option value="MEI">MEI</option>
                <option value="LAT">LAT</option>
                <option value="ZAG">ZAG</option>
                <option value="GOL">GOL</option>
              </select>
              <button
                type="submit"
                disabled={isPending}
                className="fn-btn fn-btn-sky fn-btn-sm w-full sm:w-auto"
              >
                + Adicionar
              </button>
            </form>
          </div>
        )}
      </div>

      {/* CARTINHAS EVOLUTIVAS DO ELENCO */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold sm:text-2xl">
            🃏 Cartinhas do Elenco ({activeRegular.length})
          </h2>
          <span className="text-xs font-extrabold text-[var(--text-muted)]">
            Clique em uma cartinha para ver medalhas &amp; conquistas
          </span>
        </div>

        <div className="grid grid-cols-1 justify-items-center gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {activeRegular.map((p) => (
            <div
              key={p.member.id}
              onClick={() => setSelectedProfileId(p.member.id)}
              className={`cursor-pointer rounded-3xl p-1 transition-all ${
                selectedProfile.member.id === p.member.id
                  ? 'ring-4 ring-[var(--fn-sky-500)]'
                  : ''
              }`}
            >
              <PlayerCard profile={p} teamName={team.name} compact />
            </div>
          ))}
        </div>
      </section>

      {/* CONQUISTAS DO JOGADOR SELECIONADO */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold sm:text-2xl">
          🏅 Medalhas &amp; Conquistas — {selectedProfile.member.nickname}
        </h2>
        <AchievementsGrid achievements={selectedProfile.achievements} />
      </section>

      {/* RIVALIDADE HEAD-TO-HEAD */}
      <section>
        <H2HCompare
          profiles={profiles}
          matches={matches}
          stats={stats}
          defaultMemberAId={myMember.member.id}
        />
      </section>

      {/* GESTÃO DE PAPÉIS, AVULSOS E CONFIGURAÇÕES */}
      <section className="fn-card space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-bold sm:text-xl">🛡️ Gestão de Membros &amp; Regras</h3>
          {isAdmin && (
            <button
              type="button"
              disabled={isPending}
              onClick={handleToggleBagre}
              className={`fn-btn fn-btn-sm w-full sm:w-auto ${
                team.bagre_voting_enabled ? 'fn-btn-gold' : 'fn-btn-outline'
              }`}
            >
              🐟 Votação Bagre: {team.bagre_voting_enabled ? 'ON' : 'OFF'}
            </button>
          )}
        </div>

        <div className="space-y-2">
          {[...activeRegular, ...activeGuests].map((p) => {
            const isSelf = p.member.id === myMember.member.id;
            return (
              <div
                key={p.member.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-2.5 sm:px-3.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate font-display text-sm font-bold">
                    {p.member.nickname} {isSelf ? '(Você)' : ''}
                  </div>
                  <div className="text-xs font-extrabold text-[var(--text-muted)]">
                    {p.member.position} · OVR {p.overall}{' '}
                    {p.member.isGuest ? '· Avulso' : ''}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {!p.member.isGuest && isAdmin ? (
                    <select
                      aria-label={`Papel de ${p.member.nickname}`}
                      value={p.member.role}
                      disabled={isPending}
                      onChange={(e) =>
                        handleRoleChange(p.member.id, e.target.value as TeamRole)
                      }
                      className="rounded-xl border-2 border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-base font-extrabold sm:text-xs"
                    >
                      <option value="admin">🛡️ Admin</option>
                      <option value="captain">⭐ Capitão</option>
                      <option value="player">⚽ Jogador</option>
                    </select>
                  ) : (
                    <span className="fn-badge fn-badge-neutral !text-[11px]">
                      {p.member.isGuest
                        ? '⚡ Avulso'
                        : p.member.role === 'admin'
                        ? '🛡️ Admin'
                        : p.member.role === 'captain'
                        ? '⭐ Capitão'
                        : '⚽ Jogador'}
                    </span>
                  )}

                  {(isSelf || (isAdmin && !p.member.isGuest) || (isManager && p.member.isGuest)) && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleRemoveOrLeave(p.member.id, isSelf)}
                      className="fn-btn fn-btn-coral fn-btn-sm !px-2.5 !py-1 !text-xs"
                    >
                      {isSelf ? 'Sair' : 'Remover'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
