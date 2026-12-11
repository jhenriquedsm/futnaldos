'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState, useTransition } from 'react';
import { saveSumulaAction } from '@/app/actions/matches';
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
} from '@/types/database';

interface EditablePlayerRow {
  memberId: string;
  included: boolean;
  side: MatchSide;
  goals: number;
  assists: number;
  ownGoals: number;
  saves: number;
  cleanSheet: boolean;
}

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

  const activeOrParticipated = useMemo(() => {
    const statIds = new Set(existingStats.map((s) => s.member_id));
    return profiles.filter((p) => p.member.isActive || statIds.has(p.member.id));
  }, [profiles, existingStats]);

  const [mode, setMode] = useState<MatchMode>(match.mode);
  const [teamAName, setTeamAName] = useState(match.team_a_name);
  const [teamBName, setTeamBName] = useState(match.team_b_name);
  const [openVoting, setOpenVoting] = useState(match.voting_status !== 'finished');

  const initialManualOpp = useMemo(() => {
    if (match.mode !== 'adversario') return 0;
    const ownGoalsA = existingStats.reduce((s, r) => s + r.own_goals, 0);
    return Math.max(0, match.score_b - ownGoalsA);
  }, [match, existingStats]);

  const [manualOppGoals, setManualOppGoals] = useState(initialManualOpp);

  const [rows, setRows] = useState<Record<string, EditablePlayerRow>>(() => {
    const statMap = new Map(existingStats.map((s) => [s.member_id, s]));
    const attMap = new Map(attendance.map((a) => [a.member_id, a]));
    const hasExisting = existingStats.length > 0;
    const out: Record<string, EditablePlayerRow> = {};

    activeOrParticipated.forEach((p, idx) => {
      const st = statMap.get(p.member.id);
      const att = attMap.get(p.member.id);
      const included = hasExisting
        ? Boolean(st)
        : att
        ? att.status === 'yes'
        : true;
      const side: MatchSide =
        st?.side ?? att?.assigned_side ?? (idx % 2 === 0 ? 'A' : 'B');

      out[p.member.id] = {
        memberId: p.member.id,
        included,
        side,
        goals: st?.goals ?? 0,
        assists: st?.assists ?? 0,
        ownGoals: st?.own_goals ?? 0,
        saves: st?.saves ?? 0,
        cleanSheet: st?.clean_sheet ?? false,
      };
    });

    return out;
  });

  const includedRows = Object.values(rows).filter((r) => r.included);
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

  return (
    <div className="fn-card p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="fn-badge fn-badge-green">⚡ SÚMULA RÁPIDA</span>
          <h2 className="mt-1 text-2xl font-bold">
            {isManager ? 'Lançar Gols, Assistências & Defesas' : 'Resumo da Súmula'}
          </h2>
        </div>

        {isManager && (
          <div className="inline-flex gap-1 rounded-2xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('racha');
                setTeamAName('Time Coletes');
                setTeamBName('Sem Colete');
              }}
              className={`rounded-xl px-3 py-1.5 font-display text-xs font-bold ${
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
              className={`rounded-xl px-3 py-1.5 font-display text-xs font-bold ${
                mode === 'adversario' ? 'bg-[var(--bg-surface)] shadow-sm' : 'text-[var(--text-muted)]'
              }`}
            >
              🏟️ Contra Adversário
            </button>
          </div>
        )}
      </div>

      {/* Placar Automático */}
      <div className="grid grid-cols-3 items-center gap-3 rounded-2xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)] p-4 text-center">
        <div>
          {isManager ? (
            <input
              type="text"
              value={teamAName}
              onChange={(e) => setTeamAName(e.target.value)}
              className="fn-input !py-1.5 text-center font-display !text-sm"
            />
          ) : (
            <div className="font-display text-base font-bold">{teamAName}</div>
          )}
          <div className="mt-1 font-display tabular text-4xl font-bold text-[var(--fn-green-600)]">
            {scoreboard.scoreA}
          </div>
        </div>

        <div className="font-display text-2xl font-bold text-[var(--text-muted)]">×</div>

        <div>
          {isManager ? (
            <input
              type="text"
              value={teamBName}
              onChange={(e) => setTeamBName(e.target.value)}
              className="fn-input !py-1.5 text-center font-display !text-sm"
            />
          ) : (
            <div className="font-display text-base font-bold">{teamBName}</div>
          )}
          <div className="mt-1 flex items-center justify-center gap-2">
            {isManager && mode === 'adversario' && (
              <button
                type="button"
                onClick={() => setManualOppGoals((g) => Math.max(0, g - 1))}
                className="fn-btn fn-btn-outline fn-btn-sm"
              >
                −
              </button>
            )}
            <span className="font-display tabular text-4xl font-bold text-[var(--fn-sky-600)]">
              {scoreboard.scoreB}
            </span>
            {isManager && mode === 'adversario' && (
              <button
                type="button"
                onClick={() => setManualOppGoals((g) => g + 1)}
                className="fn-btn fn-btn-sky fn-btn-sm"
              >
                +
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Jogadores */}
      <div className="grid gap-3 md:grid-cols-2">
        {activeOrParticipated.map((p) => {
          const r = rows[p.member.id];
          if (!r) return null;
          if (!isManager && !r.included) return null;

          return (
            <div
              key={p.member.id}
              className={`rounded-2xl border-2 p-3 transition-opacity ${
                r.included
                  ? 'border-[var(--border-default)] bg-[var(--bg-subtle)]'
                  : 'border-dashed border-[var(--border-default)] bg-[var(--bg-surface)] opacity-55'
              }`}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  {isManager && (
                    <input
                      type="checkbox"
                      checked={r.included}
                      onChange={(e) => updateRow(p.member.id, { included: e.target.checked })}
                      className="h-4 w-4 accent-[var(--fn-green-500)]"
                      aria-label={`Incluir ${p.member.nickname}`}
                    />
                  )}
                  <AvatarSVG config={p.member.avatar} size={36} />
                  <div className="min-w-0">
                    <div className="truncate font-display text-sm font-bold">
                      {p.member.nickname}
                    </div>
                    <div className="text-[11px] font-extrabold text-[var(--text-muted)]">
                      {p.member.position} {p.member.isGuest ? '· Avulso' : ''}
                    </div>
                  </div>
                </div>

                {mode === 'racha' && (
                  <button
                    type="button"
                    disabled={!isManager}
                    onClick={() =>
                      updateRow(p.member.id, { side: r.side === 'A' ? 'B' : 'A' })
                    }
                    className={`fn-badge !text-[11px] ${
                      r.side === 'A' ? 'fn-badge-green' : 'fn-badge-sky'
                    }`}
                  >
                    {r.side === 'A' ? '🦺 Lado A' : '⚫ Lado B'}
                  </button>
                )}
              </div>

              <div className="mb-2 font-mono tabular text-xs font-bold text-[var(--text-secondary)]">
                ⚽ {r.goals}G · 🎯 {r.assists}A
                {r.ownGoals > 0 ? ` · ❌ ${r.ownGoals}GC` : ''}
                {r.saves > 0 ? ` · 🧤 ${r.saves} Def` : ''}
                {r.cleanSheet ? ' · 🧱 Sem Gol' : ''}
              </div>

              {isManager && r.included && (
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
                  <button
                    type="button"
                    onClick={() => bump(p.member.id, 'ownGoals', 1)}
                    className="fn-btn fn-btn-coral fn-btn-sm"
                  >
                    +GC
                  </button>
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
        })}
      </div>

      {isManager && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-[var(--border-default)] pt-4">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-extrabold text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={openVoting}
              onChange={(e) => setOpenVoting(e.target.checked)}
              className="h-4 w-4 accent-[var(--fn-green-500)]"
            />
            Abrir votação pós-jogo (MVP, Garçom, Paredão &amp; Bagre) ao salvar
          </label>

          <button
            type="button"
            disabled={isPending}
            onClick={handleSave}
            className="fn-btn fn-btn-primary fn-btn-lg"
          >
            {isPending ? 'Salvando súmula...' : '✅ Salvar Súmula & Distribuir XP'}
          </button>
        </div>
      )}
    </div>
  );
}
