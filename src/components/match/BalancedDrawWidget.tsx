'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { saveBalancedDrawAction, setAttendanceAction } from '@/app/actions/matches';
import { drawBalancedTeams, type BalancedDrawResult } from '@/lib/domain/team-draw';
import { useToast } from '@/components/ui/ToastProvider';
import type { ComputedMemberProfile } from '@/lib/domain/compute-team-state';
import type { MatchAttendanceRow } from '@/types/database';

interface BalancedDrawWidgetProps {
  teamId: string;
  matchId: string;
  teamAName: string;
  teamBName: string;
  isManager: boolean;
  profiles: ComputedMemberProfile[];
  attendance: MatchAttendanceRow[];
}

export function BalancedDrawWidget({
  teamId,
  matchId,
  teamAName,
  teamBName,
  isManager,
  profiles,
  attendance,
}: BalancedDrawWidgetProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  const activeProfiles = profiles.filter((p) => p.member.isActive);
  const attMap = new Map(attendance.map((a) => [a.member_id, a]));

  const confirmedProfiles = activeProfiles.filter(
    (p) => attMap.get(p.member.id)?.status === 'yes'
  );

  // Build initial draw from saved assigned_side if present
  const savedA = confirmedProfiles.filter((p) => attMap.get(p.member.id)?.assigned_side === 'A');
  const savedB = confirmedProfiles.filter((p) => attMap.get(p.member.id)?.assigned_side === 'B');

  const [draw, setDraw] = useState<BalancedDrawResult | null>(() => {
    if (savedA.length === 0 && savedB.length === 0) return null;
    const toCand = (p: ComputedMemberProfile) => ({
      memberId: p.member.id,
      name: p.member.nickname,
      position: p.member.position,
      overall: p.overall,
    });
    const avg = (arr: ComputedMemberProfile[]) =>
      arr.length
        ? Number((arr.reduce((s, x) => s + x.overall, 0) / arr.length).toFixed(1))
        : 0;
    return {
      teamA: savedA.map(toCand),
      teamB: savedB.map(toCand),
      avgA: avg(savedA),
      avgB: avg(savedB),
    };
  });

  const handleShuffle = () => {
    if (confirmedProfiles.length < 2) {
      toast('Precisa de pelo menos 2 confirmados para sortear!', 'coral');
      return;
    }
    const candidates = confirmedProfiles.map((p) => ({
      memberId: p.member.id,
      name: p.member.nickname,
      position: p.member.position,
      overall: p.overall,
    }));
    const result = drawBalancedTeams(candidates, { jitter: 4 });
    setDraw(result);
    toast(
      `🎲 Sorteio equilibrado! ${teamAName} (${result.avgA}) vs ${teamBName} (${result.avgB})`,
      'sky'
    );
  };

  const handleSaveDraw = () => {
    if (!draw) return;
    startTransition(async () => {
      const assignments = [
        ...draw.teamA.map((p) => ({ memberId: p.memberId, side: 'A' as const })),
        ...draw.teamB.map((p) => ({ memberId: p.memberId, side: 'B' as const })),
      ];
      const res = await saveBalancedDrawAction({ teamId, matchId, assignments });
      if (!res.ok) {
        toast(res.error ?? 'Erro ao salvar sorteio', 'coral');
        return;
      }
      toast('✅ Times do sorteio salvos para a súmula!', 'green');
      router.refresh();
    });
  };

  const handleManagerToggleConfirm = (memberId: string, currentlyYes: boolean) => {
    startTransition(async () => {
      const res = await setAttendanceAction({
        teamId,
        matchId,
        memberId,
        status: currentlyYes ? 'no' : 'yes',
      });
      if (!res.ok) toast(res.error ?? 'Erro ao atualizar presença', 'coral');
      else router.refresh();
    });
  };

  return (
    <div className="fn-card space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <span className="fn-badge fn-badge-green">
            ✅ {confirmedProfiles.length} CONFIRMADOS
          </span>
          <h3 className="mt-1 text-lg font-bold sm:text-xl">Lista de Presença &amp; Sorteio por OVR</h3>
          <p className="text-xs font-bold text-[var(--text-secondary)]">
            Goleiros (GOL) são separados automaticamente e os times ficam equilibrados pela média de OVR.
          </p>
        </div>

        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <button
            type="button"
            onClick={handleShuffle}
            className="fn-btn fn-btn-purple fn-btn-sm flex-1 sm:flex-initial"
          >
            🎲 Sortear Times
          </button>
          {isManager && draw && (
            <button
              type="button"
              disabled={isPending}
              onClick={handleSaveDraw}
              className="fn-btn fn-btn-primary fn-btn-sm flex-1 sm:flex-initial"
            >
              💾 Salvar Divisão
            </button>
          )}
        </div>
      </div>

      {/* Lista de todos os membros ativos para ver / confirmar */}
      <div className="flex flex-wrap gap-2">
        {activeProfiles.map((p) => {
          const st = attMap.get(p.member.id)?.status;
          const isYes = st === 'yes';
          return (
            <button
              key={p.member.id}
              type="button"
              disabled={!isManager || isPending}
              onClick={() => handleManagerToggleConfirm(p.member.id, isYes)}
              title={isManager ? 'Clique para alternar confirmação' : undefined}
              className={`min-h-[38px] max-w-full truncate rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition-all ${
                st === 'yes'
                  ? 'border-[var(--fn-green-500)] bg-[var(--fn-green-100)] text-[var(--fn-green-text)]'
                  : st === 'maybe'
                  ? 'border-[var(--fn-gold-500)] bg-[var(--fn-gold-100)] text-[var(--fn-gold-text)]'
                  : st === 'no'
                  ? 'border-[var(--fn-coral-500)] bg-[var(--fn-coral-100)] text-[var(--fn-coral-text)] line-through'
                  : 'border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-muted)]'
              }`}
            >
              {st === 'yes' ? '✓ ' : st === 'maybe' ? '? ' : st === 'no' ? '✕ ' : '· '}
              {p.member.nickname} ({p.member.position} · {p.overall})
            </button>
          );
        })}
      </div>

      {draw && (
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { title: `🦺 ${teamAName}`, avg: draw.avgA, list: draw.teamA, badge: 'fn-badge-green' },
            { title: `⚫ ${teamBName}`, avg: draw.avgB, list: draw.teamB, badge: 'fn-badge-sky' },
          ].map((col) => (
            <div
              key={col.title}
              className="min-w-0 rounded-2xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)] p-3.5"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="truncate font-display text-sm font-bold">{col.title}</span>
                <span className={`fn-badge shrink-0 ${col.badge}`}>OVR {col.avg}</span>
              </div>
              <div className="space-y-1.5">
                {col.list.map((p) => (
                  <div
                    key={p.memberId}
                    className="flex items-center justify-between gap-2 border-b border-dashed border-[var(--border-default)] pb-1 text-sm font-extrabold last:border-none"
                  >
                    <span className="min-w-0 truncate">
                      {p.name}{' '}
                      <small className="text-[var(--text-muted)]">({p.position})</small>
                    </span>
                    <span className="shrink-0 font-mono text-xs">{p.overall}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
