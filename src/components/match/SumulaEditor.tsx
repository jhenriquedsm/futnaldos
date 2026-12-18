'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, useTransition } from 'react';
import { saveSumulaAction } from '@/app/actions/matches';
import { addGuestMemberAction } from '@/app/actions/teams';
import {
  buildGuestMemberProfile,
  buildInitialSumulaRows,
  filterAvailableSumulaMembers,
  mergeMissingMembersIntoSumulaRows,
  moveSumulaPlayerToSide,
  splitSumulaParticipantsBySide,
  syncOpenVotingWithMatchStatus,
  type EditablePlayerRow,
} from '@/lib/domain/sumula';
import { calculateMatchScoreFromStats } from '@/lib/domain/team-draw';
import { AvatarSVG } from '@/components/ui/AvatarSVG';
import { useToast } from '@/components/ui/ToastProvider';
import type { ComputedMemberProfile } from '@/lib/domain/compute-team-state';
import type {
  MatchAttendanceRow,
  MatchMode,
  MatchPlayerStatRow,
  MatchRow,
  MatchSide,
  PlayerPosition,
} from '@/types/database';

interface SumulaEditorProps {
  teamId: string;
  match: MatchRow;
  profiles: ComputedMemberProfile[];
  attendance: MatchAttendanceRow[];
  existingStats: MatchPlayerStatRow[];
  isManager: boolean;
}

export function SumulaEditor({
  teamId,
  match,
  profiles,
  attendance,
  existingStats,
  isManager,
}: SumulaEditorProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [isAddingGuest, startAddGuestTransition] = useTransition();

  const [localAddedGuests, setLocalAddedGuests] = useState<ComputedMemberProfile[]>([]);

  const allKnownProfiles = useMemo(() => {
    const existingIds = new Set(profiles.map((p) => p.member.id));
    return [
      ...profiles,
      ...localAddedGuests.filter((g) => !existingIds.has(g.member.id)),
    ];
  }, [profiles, localAddedGuests]);

  const activeOrParticipated = useMemo(() => {
    const statIds = new Set(existingStats.map((s) => s.member_id));
    return allKnownProfiles.filter(
      (p) => p.member.isActive || statIds.has(p.member.id)
    );
  }, [allKnownProfiles, existingStats]);

  const [mode, setMode] = useState<MatchMode>(match.mode);
  const [teamAName, setTeamAName] = useState(match.team_a_name);
  const [teamBName, setTeamBName] = useState(match.team_b_name);
  const [openVoting, setOpenVoting] = useState(match.voting_status !== 'finished');
  const [memberSearch, setMemberSearch] = useState('');

  const [guestName, setGuestName] = useState('');
  const [guestPosition, setGuestPosition] = useState<PlayerPosition>('CORINGA');
  const [guestSide, setGuestSide] = useState<MatchSide>('A');

  const [draggedMemberId, setDraggedMemberId] = useState<string | null>(null);
  const [dragOverSide, setDragOverSide] = useState<MatchSide | null>(null);

  useEffect(() => {
    setOpenVoting((prev) => syncOpenVotingWithMatchStatus(prev, match.voting_status));
  }, [match.voting_status]);

  const initialManualOpp = useMemo(() => {
    if (match.mode !== 'adversario') return 0;
    const ownGoalsA = existingStats.reduce((s, r) => s + r.own_goals, 0);
    return Math.max(0, match.score_b - ownGoalsA);
  }, [match, existingStats]);

  const [manualOppGoals, setManualOppGoals] = useState(initialManualOpp);

  const [rows, setRows] = useState<Record<string, EditablePlayerRow>>(() =>
    buildInitialSumulaRows(activeOrParticipated, attendance, existingStats)
  );

  useEffect(() => {
    setRows((prev) =>
      mergeMissingMembersIntoSumulaRows(
        prev,
        activeOrParticipated,
        attendance,
        existingStats
      )
    );
  }, [activeOrParticipated, attendance, existingStats]);

  const participatingProfiles = useMemo(
    () => activeOrParticipated.filter((p) => rows[p.member.id]?.included),
    [activeOrParticipated, rows]
  );

  const { teamA: teamAProfiles, teamB: teamBProfiles } = useMemo(
    () => splitSumulaParticipantsBySide(activeOrParticipated, rows),
    [activeOrParticipated, rows]
  );

  const availableProfiles = useMemo(
    () => filterAvailableSumulaMembers(activeOrParticipated, rows, memberSearch),
    [activeOrParticipated, rows, memberSearch]
  );

  const totalNotIncluded = useMemo(
    () =>
      activeOrParticipated.filter(
        (p) => rows[p.member.id] && !rows[p.member.id].included
      ).length,
    [activeOrParticipated, rows]
  );

  const includedRows = useMemo(
    () =>
      participatingProfiles
        .map((p) => rows[p.member.id])
        .filter((r): r is EditablePlayerRow => Boolean(r)),
    [participatingProfiles, rows]
  );

  const scoreboard = calculateMatchScoreFromStats(
    mode,
    includedRows.map((r) => ({ side: r.side, goals: r.goals, own_goals: r.ownGoals })),
    manualOppGoals
  );

  const updateRow = (memberId: string, patch: Partial<EditablePlayerRow>) => {
    setRows((prev) => ({
      ...prev,
      [memberId]: { ...prev[memberId], ...patch },
    }));
  };

  const movePlayerToSide = (memberId: string, side: MatchSide) => {
    setRows((prev) => moveSumulaPlayerToSide(prev, memberId, side));
  };

  const bump = (
    memberId: string,
    field: 'goals' | 'assists' | 'ownGoals' | 'saves',
    delta: number
  ) => {
    setRows((prev) => ({
      ...prev,
      [memberId]: {
        ...prev[memberId],
        included: true,
        [field]: Math.max(0, prev[memberId][field] + delta),
      },
    }));
  };

  const handleAddGuest = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = guestName.trim();
    if (trimmed.length < 2) {
      toast('Nome do avulso precisa ter pelo menos 2 letras.', 'coral');
      return;
    }

    const targetSide: MatchSide = mode === 'adversario' ? 'A' : guestSide;

    startAddGuestTransition(async () => {
      const res = await addGuestMemberAction({
        teamId,
        guestName: trimmed,
        guestPosition,
        matchId: match.id,
      });
      if (!res.ok || !res.data?.member) {
        toast(res.error ?? 'Erro ao adicionar jogador avulso', 'coral');
        return;
      }

      const guestProfile = buildGuestMemberProfile(res.data.member);
      setLocalAddedGuests((prev) => [...prev, guestProfile]);
      setRows((prev) =>
        moveSumulaPlayerToSide(prev, guestProfile.member.id, targetSide)
      );
      setGuestName('');
      const targetName = targetSide === 'A' ? teamAName : teamBName;
      toast(
        mode === 'racha'
          ? `⚡ Avulso ${guestProfile.member.nickname} lançado em ${targetName}!`
          : `⚡ Avulso ${guestProfile.member.nickname} adicionado à súmula!`,
        'sky'
      );
      router.refresh();
    });
  };

  const handleSave = () => {
    startTransition(async () => {
      const res = await saveSumulaAction({
        teamId,
        matchId: match.id,
        mode,
        teamAName,
        teamBName,
        manualOpponentGoals: manualOppGoals,
        openVoting,
        stats: includedRows.map((r) => ({
          memberId: r.memberId,
          side: r.side,
          goals: r.goals,
          assists: r.assists,
          ownGoals: r.ownGoals,
          saves: r.saves,
          cleanSheet: r.cleanSheet,
        })),
      });
      if (!res.ok) {
        toast(res.error ?? 'Erro ao salvar súmula', 'coral');
        return;
      }
      toast(
        `⚽ Apita o juiz! Placar ${scoreboard.scoreA} × ${scoreboard.scoreB} salvo e XP atualizado!`,
        'green'
      );
      router.refresh();
    });
  };

  const DRAG_MIME = 'application/x-futnaldos-member';

  const handleCardDragStart = (
    e: React.DragEvent<HTMLElement>,
    memberId: string
  ) => {
    if (!isManager || mode !== 'racha') return;
    e.dataTransfer.setData(DRAG_MIME, memberId);
    e.dataTransfer.setData('text/plain', memberId);
    e.dataTransfer.effectAllowed = 'move';
    setDraggedMemberId(memberId);
  };

  const handleCardDragEnd = () => {
    setDraggedMemberId(null);
    setDragOverSide(null);
  };

  const handleColumnDragOver = (
    e: React.DragEvent<HTMLDivElement>,
    side: MatchSide
  ) => {
    if (!isManager || mode !== 'racha') return;
    if (!draggedMemberId && !e.dataTransfer.types.includes(DRAG_MIME)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const draggedRow = draggedMemberId ? rows[draggedMemberId] : null;
    if (draggedRow?.included && draggedRow.side === side) {
      if (dragOverSide === side) setDragOverSide(null);
      return;
    }
    if (dragOverSide !== side) {
      setDragOverSide(side);
    }
  };

  const handleColumnDragLeave = (
    e: React.DragEvent<HTMLDivElement>,
    side: MatchSide
  ) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setDragOverSide((prev) => (prev === side ? null : prev));
    }
  };

  const handleColumnDrop = (
    e: React.DragEvent<HTMLDivElement>,
    side: MatchSide
  ) => {
    e.preventDefault();
    const memberId =
      e.dataTransfer.getData(DRAG_MIME) || draggedMemberId;
    setDraggedMemberId(null);
    setDragOverSide(null);
    if (!isManager || mode !== 'racha' || !memberId) return;
    if (!activeOrParticipated.some((p) => p.member.id === memberId)) return;
    movePlayerToSide(memberId, side);
  };

  const renderPlayerCard = (p: ComputedMemberProfile) => {
    const r = rows[p.member.id];
    if (!r) return null;
    const isDraggable = isManager && mode === 'racha';
    const isBeingDragged = draggedMemberId === p.member.id;
    const otherSide: MatchSide = r.side === 'A' ? 'B' : 'A';
    const otherSideName = otherSide === 'A' ? teamAName : teamBName;

    return (
      <div
        key={p.member.id}
        draggable={isDraggable}
        onDragStart={(e) => handleCardDragStart(e, p.member.id)}
        onDragEnd={handleCardDragEnd}
        className={`min-w-0 rounded-2xl border-2 border-[var(--border-default)] bg-[var(--bg-surface)] p-3 transition-all ${
          isDraggable ? 'lg:cursor-grab lg:active:cursor-grabbing' : ''
        } ${isBeingDragged ? 'opacity-50 scale-[0.98]' : ''}`}
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {isDraggable && (
              <span
                aria-hidden="true"
                title="Arraste para mover de time"
                className="hidden select-none text-sm font-bold text-[var(--text-muted)] lg:inline"
              >
                ⠿
              </span>
            )}
            <AvatarSVG config={p.member.avatar} size={34} />
            <div className="min-w-0">
              <div className="truncate font-display text-sm font-bold">
                {p.member.nickname}
              </div>
              <div className="text-[11px] font-extrabold text-[var(--text-muted)]">
                {p.member.position}
                {p.member.isGuest ? ' · ⚡ Avulso' : ''}
              </div>
            </div>
          </div>

          {isManager && (
            <div className="flex items-center gap-1.5 shrink-0">
              {mode === 'racha' && (
                <button
                  type="button"
                  onClick={() => movePlayerToSide(p.member.id, otherSide)}
                  title={`Mover ${p.member.nickname} para ${otherSideName}`}
                  aria-label={`Mover ${p.member.nickname} para ${otherSideName}`}
                  className={`rounded-xl border-2 px-2 py-1 text-[11px] font-extrabold transition-colors ${
                    otherSide === 'B'
                      ? 'border-[var(--fn-sky-500)] bg-[var(--fn-sky-100)] text-[var(--fn-sky-text)] hover:opacity-90'
                      : 'border-[var(--fn-green-500)] bg-[var(--fn-green-100)] text-[var(--fn-green-text)] hover:opacity-90'
                  }`}
                >
                  {otherSide === 'B' ? '→ Time B' : '← Time A'}
                </button>
              )}
              <button
                type="button"
                onClick={() => updateRow(p.member.id, { included: false })}
                title={`Remover ${p.member.nickname} da súmula`}
                aria-label={`Remover ${p.member.nickname} da súmula`}
                className="rounded-xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)] px-2 py-1 text-[11px] font-extrabold text-[var(--text-muted)] hover:border-[var(--fn-coral-500)] hover:text-[var(--fn-coral-text)]"
              >
                ✕
              </button>
            </div>
          )}
        </div>

        <div className="mb-2 font-mono tabular text-xs font-bold text-[var(--text-secondary)]">
          ⚽ {r.goals}G · 🎯 {r.assists}A
          {r.ownGoals > 0 ? ` · ❌ ${r.ownGoals}GC` : ''}
          {r.saves > 0 ? ` · 🧤 ${r.saves} Def` : ''}
          {r.cleanSheet ? ' · 🧱 Sem Gol' : ''}
        </div>

        {isManager && (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => bump(p.member.id, 'goals', 1)}
              className="fn-btn fn-btn-primary fn-btn-sm"
            >
              +1 ⚽
            </button>
            {r.goals > 0 && (
              <button
                type="button"
                onClick={() => bump(p.member.id, 'goals', -1)}
                className="fn-btn fn-btn-outline fn-btn-sm"
              >
                -G
              </button>
            )}
            <button
              type="button"
              onClick={() => bump(p.member.id, 'assists', 1)}
              className="fn-btn fn-btn-sky fn-btn-sm"
            >
              +1 🎯
            </button>
            {r.assists > 0 && (
              <button
                type="button"
                onClick={() => bump(p.member.id, 'assists', -1)}
                className="fn-btn fn-btn-outline fn-btn-sm"
              >
                -A
              </button>
            )}
            <button
              type="button"
              onClick={() => bump(p.member.id, 'saves', 1)}
              className="fn-btn fn-btn-outline fn-btn-sm"
            >
              +1 🧤
            </button>
            {r.saves > 0 && (
              <button
                type="button"
                onClick={() => bump(p.member.id, 'saves', -1)}
                className="fn-btn fn-btn-outline fn-btn-sm"
              >
                -Def
              </button>
            )}
            <button
              type="button"
              onClick={() => bump(p.member.id, 'ownGoals', 1)}
              className="fn-btn fn-btn-coral fn-btn-sm"
            >
              +GC
            </button>
            {r.ownGoals > 0 && (
              <button
                type="button"
                onClick={() => bump(p.member.id, 'ownGoals', -1)}
                className="fn-btn fn-btn-outline fn-btn-sm"
              >
                -GC
              </button>
            )}
            <button
              type="button"
              onClick={() => updateRow(p.member.id, { cleanSheet: !r.cleanSheet })}
              className={`fn-btn fn-btn-sm ${
                r.cleanSheet ? 'fn-btn-gold' : 'fn-btn-outline'
              }`}
            >
              🧱 Clean Sheet
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fn-card space-y-5 p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="min-w-0">
          <span className="fn-badge fn-badge-green">⚡ SÚMULA RÁPIDA</span>
          <h2 className="mt-1 text-xl font-bold sm:text-2xl">
            {isManager ? 'Lançar Gols, Assistências & Defesas' : 'Resumo da Súmula'}
          </h2>
        </div>

        {isManager && (
          <div className="grid w-full grid-cols-2 gap-1 rounded-2xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)] p-1 sm:inline-flex sm:w-auto">
            <button
              type="button"
              onClick={() => {
                setMode('racha');
                setTeamAName('Time Coletes');
                setTeamBName('Sem Colete');
              }}
              className={`min-h-[38px] rounded-xl px-2.5 py-1.5 font-display text-xs font-bold transition-colors sm:px-3 ${
                mode === 'racha' ? 'bg-[var(--bg-surface)] shadow-sm' : 'text-[var(--text-muted)]'
              }`}
            >
              👕 Racha Interno
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('adversario');
                setTeamAName('Nosso Time');
                setTeamBName('Adversário');
              }}
              className={`min-h-[38px] rounded-xl px-2.5 py-1.5 font-display text-xs font-bold transition-colors sm:px-3 ${
                mode === 'adversario' ? 'bg-[var(--bg-surface)] shadow-sm' : 'text-[var(--text-muted)]'
              }`}
            >
              🏟️ Contra Adversário
            </button>
          </div>
        )}
      </div>

      {/* Placar Automático */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 rounded-2xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)] p-3 text-center sm:gap-4 sm:p-4">
        <div className="min-w-0">
          {isManager ? (
            <input
              type="text"
              value={teamAName}
              onChange={(e) => setTeamAName(e.target.value)}
              aria-label="Nome do Time A"
              className="fn-input min-w-0 !py-1.5 text-center font-display sm:!text-sm"
            />
          ) : (
            <div className="truncate font-display text-sm font-bold sm:text-base">{teamAName}</div>
          )}
          <div className="mt-1 font-display tabular text-3xl font-bold text-[var(--stat-green)] sm:text-4xl">
            {scoreboard.scoreA}
          </div>
        </div>

        <div className="px-1 font-display text-xl font-bold text-[var(--text-muted)] sm:text-2xl">×</div>

        <div className="min-w-0">
          {isManager ? (
            <input
              type="text"
              value={teamBName}
              onChange={(e) => setTeamBName(e.target.value)}
              aria-label="Nome do Time B"
              className="fn-input min-w-0 !py-1.5 text-center font-display sm:!text-sm"
            />
          ) : (
            <div className="truncate font-display text-sm font-bold sm:text-base">{teamBName}</div>
          )}
          <div className="mt-1 flex items-center justify-center gap-1.5 sm:gap-2">
            {isManager && mode === 'adversario' && (
              <button
                type="button"
                onClick={() => setManualOppGoals((g) => Math.max(0, g - 1))}
                className="fn-btn fn-btn-outline fn-btn-sm !px-2.5"
              >
                −
              </button>
            )}
            <span className="font-display tabular text-3xl font-bold text-[var(--stat-sky)] sm:text-4xl">
              {scoreboard.scoreB}
            </span>
            {isManager && mode === 'adversario' && (
              <button
                type="button"
                onClick={() => setManualOppGoals((g) => g + 1)}
                className="fn-btn fn-btn-sky fn-btn-sm !px-2.5"
              >
                +
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bloco 1: Jogadores na Súmula */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold">
            👥 Jogadores na Súmula ({participatingProfiles.length})
          </h3>
          {isManager && (
            <span className="text-xs font-extrabold text-[var(--text-muted)]">
              {mode === 'racha'
                ? 'Arraste jogadores entre os times ou use o botão de mover'
                : 'Lance gols, assistências, defesas ou remova da partida'}
            </span>
          )}
        </div>

        {mode === 'racha' ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {(
              [
                {
                  side: 'A' as const,
                  title: `🦺 ${teamAName}`,
                  players: teamAProfiles,
                  badgeClass: 'fn-badge-green',
                  ringClass: 'border-[var(--fn-green-500)] ring-4 ring-[var(--fn-green-500)]/25',
                  headerBorder: 'border-[var(--fn-green-500)]',
                },
                {
                  side: 'B' as const,
                  title: `⚫ ${teamBName}`,
                  players: teamBProfiles,
                  badgeClass: 'fn-badge-sky',
                  ringClass: 'border-[var(--fn-sky-500)] ring-4 ring-[var(--fn-sky-500)]/25',
                  headerBorder: 'border-[var(--fn-sky-500)]',
                },
              ] as const
            ).map((col) => {
              const isDropTarget = dragOverSide === col.side;
              return (
                <div
                  key={col.side}
                  data-sumula-column={col.side}
                  onDragOver={(e) => handleColumnDragOver(e, col.side)}
                  onDragLeave={(e) => handleColumnDragLeave(e, col.side)}
                  onDrop={(e) => handleColumnDrop(e, col.side)}
                  className={`min-w-0 space-y-3 rounded-2xl border-2 bg-[var(--bg-subtle)] p-3 transition-all sm:p-3.5 ${
                    isDropTarget ? col.ringClass : 'border-[var(--border-default)]'
                  }`}
                >
                  <div
                    className={`flex items-center justify-between gap-2 border-b-2 pb-2 ${col.headerBorder}`}
                  >
                    <span className="truncate font-display text-base font-bold">
                      {col.title}
                    </span>
                    <span className={`fn-badge !text-[11px] shrink-0 ${col.badgeClass}`}>
                      {col.players.length}{' '}
                      {col.players.length === 1 ? 'jogador' : 'jogadores'}
                    </span>
                  </div>

                  {col.players.length === 0 ? (
                    <div className="rounded-xl border-2 border-dashed border-[var(--border-default)] bg-[var(--bg-surface)] p-4 text-center text-xs font-bold text-[var(--text-muted)]">
                      {isManager
                        ? `Arraste um jogador para cá ou adicione abaixo em ${col.side === 'A' ? teamAName : teamBName}.`
                        : 'Nenhum jogador neste lado.'}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {col.players.map((p) => renderPlayerCard(p))}
                    </div>
                  )}

                  {isDropTarget && (
                    <div className="rounded-xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-center text-xs font-extrabold text-[var(--text-secondary)]">
                      Solte aqui para colocar em{' '}
                      {col.side === 'A' ? teamAName : teamBName}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : participatingProfiles.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-[var(--border-default)] bg-[var(--bg-subtle)] p-5 text-center text-sm font-bold text-[var(--text-secondary)]">
            {isManager
              ? 'Nenhum jogador na súmula ainda. Lance um avulso ou adicione membros do time abaixo.'
              : 'Nenhum jogador lançado na súmula ainda.'}
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {participatingProfiles.map((p) => renderPlayerCard(p))}
          </div>
        )}
      </div>

      {/* Bloco 2: Lançar Jogador Avulso direto na Súmula */}
      {isManager && (
        <form
          onSubmit={handleAddGuest}
          className="rounded-2xl border-2 border-[var(--fn-sky-500)] bg-[var(--fn-sky-100)] p-4 space-y-3"
        >
          <div>
            <div className="text-xs font-black uppercase text-[var(--fn-sky-text)]">
              ⚡ Lançar Jogador Avulso na Súmula
            </div>
            <p className="mt-0.5 text-xs font-bold text-[var(--text-secondary)]">
              Entrou alguém fora do time pra completar o racha? Lance direto no time certo — fica salvo nos avulsos do time e fora do ranking e votação.
            </p>
          </div>

          <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2 sm:flex sm:flex-wrap sm:items-center">
            <input
              type="text"
              required
              minLength={2}
              maxLength={36}
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Nome do avulso (ex: Pedrinho)"
              aria-label="Nome do jogador avulso"
              className="fn-input col-span-2 !py-2 sm:!w-auto sm:flex-1 sm:!text-sm"
            />
            <select
              value={guestPosition}
              onChange={(e) => setGuestPosition(e.target.value as PlayerPosition)}
              aria-label="Posição do jogador avulso"
              className={`fn-input !w-auto !py-2 sm:!text-sm ${
                mode === 'racha' ? '' : 'col-span-2 !w-full sm:!w-auto'
              }`}
            >
              <option value="CORINGA">CORINGA</option>
              <option value="ATA">ATA</option>
              <option value="MEI">MEI</option>
              <option value="LAT">LAT</option>
              <option value="ZAG">ZAG</option>
              <option value="GOL">GOL</option>
            </select>

            {mode === 'racha' && (
              <div className="grid grid-cols-2 rounded-xl border-2 border-[var(--border-default)] bg-[var(--bg-surface)] p-0.5 sm:inline-flex">
                <button
                  type="button"
                  onClick={() => setGuestSide('A')}
                  className={`whitespace-nowrap rounded-lg px-2 py-1.5 font-display text-xs font-bold transition-colors sm:px-2.5 ${
                    guestSide === 'A'
                      ? 'bg-[var(--fn-green-500)] text-white'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  🦺 Time A
                </button>
                <button
                  type="button"
                  onClick={() => setGuestSide('B')}
                  className={`whitespace-nowrap rounded-lg px-2 py-1.5 font-display text-xs font-bold transition-colors sm:px-2.5 ${
                    guestSide === 'B'
                      ? 'bg-[var(--fn-sky-500)] text-white'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  ⚫ Time B
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={isAddingGuest || guestName.trim().length < 2}
              className="fn-btn fn-btn-sky fn-btn-sm col-span-2 w-full sm:w-auto"
            >
              {isAddingGuest
                ? 'Adicionando...'
                : mode === 'racha'
                ? `+ Lançar no Time ${guestSide}`
                : '+ Lançar Avulso'}
            </button>
          </div>
        </form>
      )}

      {/* Bloco 3: Adicionar Membros do Time à Súmula */}
      {isManager && totalNotIncluded > 0 && (
        <div className="rounded-2xl border-2 border-dashed border-[var(--border-default)] bg-[var(--bg-surface)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold">
                ➕ Adicionar Membros do Time ({totalNotIncluded} disponíveis)
              </h3>
              <p className="text-xs font-bold text-[var(--text-secondary)]">
                {mode === 'racha'
                  ? 'Escolha Time A ou Time B, ou arraste o jogador direto para a coluna desejada.'
                  : 'Inclua jogadores cadastrados do elenco nesta partida para lançar gols, assistências e defesas.'}
              </p>
            </div>
            <input
              type="search"
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              placeholder="Buscar por apelido, nome ou posição..."
              aria-label="Buscar membros do time para adicionar à súmula"
              className="fn-input !w-full sm:!w-64 !py-1.5 !text-xs"
            />
          </div>

          {availableProfiles.length === 0 ? (
            <p className="text-xs font-bold text-[var(--text-muted)]">
              Nenhum membro encontrado para &ldquo;{memberSearch}&rdquo;.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {availableProfiles.map((p) => (
                <div
                  key={p.member.id}
                  draggable={mode === 'racha'}
                  onDragStart={(e) => handleCardDragStart(e, p.member.id)}
                  onDragEnd={handleCardDragEnd}
                  className={`flex min-w-0 items-center justify-between gap-2 rounded-xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-2 ${
                    mode === 'racha' ? 'lg:cursor-grab lg:active:cursor-grabbing' : ''
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <AvatarSVG config={p.member.avatar} size={28} />
                    <div className="min-w-0">
                      <div className="truncate font-display text-xs font-bold">
                        {p.member.nickname}
                      </div>
                      <div className="text-[10px] font-extrabold text-[var(--text-muted)]">
                        {p.member.position} {p.member.isGuest ? '· ⚡ Avulso' : ''}
                      </div>
                    </div>
                  </div>
                  {mode === 'racha' ? (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => movePlayerToSide(p.member.id, 'A')}
                        title={`Adicionar ${p.member.nickname} em ${teamAName}`}
                        className="fn-btn fn-btn-primary fn-btn-sm !px-2 !py-1 !text-[11px]"
                      >
                        + A
                      </button>
                      <button
                        type="button"
                        onClick={() => movePlayerToSide(p.member.id, 'B')}
                        title={`Adicionar ${p.member.nickname} em ${teamBName}`}
                        className="fn-btn fn-btn-sky fn-btn-sm !px-2 !py-1 !text-[11px]"
                      >
                        + B
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => movePlayerToSide(p.member.id, 'A')}
                      className="fn-btn fn-btn-primary fn-btn-sm !px-2.5 !py-1 !text-xs shrink-0"
                    >
                      + Adicionar
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {isManager && (
        <div className="flex flex-col gap-3 border-t-2 border-[var(--border-default)] pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-extrabold text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={openVoting}
              onChange={(e) => setOpenVoting(e.target.checked)}
              className="h-4 w-4 shrink-0 accent-[var(--fn-green-500)]"
            />
            {match.voting_status === 'finished'
              ? 'Reabrir votação pós-jogo (desmarcado mantém resultado já encerrado)'
              : 'Abrir votação pós-jogo (MVP, Garçom, Xerife & Bagre) ao salvar'}
          </label>

          <button
            type="button"
            disabled={isPending}
            onClick={handleSave}
            className="fn-btn fn-btn-primary fn-btn-lg w-full sm:w-auto"
          >
            {isPending ? 'Salvando súmula...' : '✅ Salvar Súmula & Distribuir XP'}
          </button>
        </div>
      )}
    </div>
  );
}
