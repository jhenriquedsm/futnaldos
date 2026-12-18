'use client';

import { useMemo, useState } from 'react';
import { AvatarSVG } from '@/components/ui/AvatarSVG';
import { computeRankings, type RankingTabKey } from '@/lib/domain/rankings';
import type { ComputedMemberProfile } from '@/lib/domain/compute-team-state';

const TABS: Array<{ key: RankingTabKey; label: string; unit: string; col: string }> = [
  { key: 'artilheiros', label: '⚽ Artilheiros', unit: 'gols', col: 'Gols' },
  { key: 'garcons', label: '🎯 Garçons', unit: 'assists', col: 'Assists' },
  { key: 'mvp', label: '👑 MVP Geral', unit: 'XP', col: 'XP Total' },
  { key: 'aproveitamento', label: '📈 Aproveitamento', unit: '%', col: 'Aprov.' },
  { key: 'xerife', label: '🛡️ Xerife', unit: 'prêmios', col: 'Xerife' },
];

export function RankingsView({ profiles }: { profiles: ComputedMemberProfile[] }) {
  const [tab, setTab] = useState<RankingTabKey>('artilheiros');
  const [includeGuests, setIncludeGuests] = useState(false);

  const rankings = useMemo(
    () => computeRankings(profiles, { includeGuests }),
    [profiles, includeGuests]
  );

  const activeTabMeta = TABS.find((t) => t.key === tab)!;
  const rows = rankings[tab];

  const podiumSlots = [
    { item: rows[1], rank: 2, medal: '🥈', bg: 'bg-slate-200 border-slate-400 text-slate-900 min-h-[80px] sm:min-h-[84px]' },
    { item: rows[0], rank: 1, medal: '👑', bg: 'bg-[#FFC800] border-[#D99B00] text-[#3a2500] min-h-[100px] sm:min-h-[108px]' },
    { item: rows[2], rank: 3, medal: '🥉', bg: 'bg-orange-200 border-orange-500 text-orange-950 min-h-[68px] sm:min-h-[70px]' },
  ];

  return (
    <div className="space-y-5">
      <div className="fn-card p-4 sm:p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="fn-scroll-x -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`fn-chip shrink-0 ${tab === t.key ? 'active' : ''}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <label className="flex w-fit cursor-pointer items-center gap-2 rounded-xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-extrabold">
            <input
              type="checkbox"
              checked={includeGuests}
              onChange={(e) => setIncludeGuests(e.target.checked)}
              className="h-4 w-4 accent-[var(--fn-sky-500)]"
            />
            Incluir avulsos
          </label>
        </div>

        {rows.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-[var(--border-default)] p-6 text-center text-sm font-bold text-[var(--text-secondary)] sm:p-8">
            {tab === 'aproveitamento'
              ? '📈 O ranking de Aproveitamento exige mínimo de 3 jogos disputados para evitar distorções!'
              : tab === 'xerife'
              ? '🛡️ Ainda não há vencedores de Xerife. Encerre a votação pós-jogo para eleger quem mandou na defesa e na marcação!'
              : '⚽ Ainda não há estatísticas registradas nessa categoria. Lance a primeira súmula!'}
          </div>
        ) : (
          <>
            {/* Pódio Top 3 */}
            <div className="my-5 grid grid-cols-3 items-end gap-2 text-center sm:gap-3">
              {podiumSlots.map((slot) =>
                slot.item ? (
                  <div key={slot.rank} className="flex min-w-0 flex-col items-center">
                    <AvatarSVG
                      config={slot.item.avatar}
                      size={slot.rank === 1 ? 56 : 44}
                    />
                    <div className="mt-1 w-full truncate px-0.5 font-display text-xs font-bold sm:text-sm">
                      {slot.item.nickname}
                    </div>
                    <div
                      className={`mt-2 w-full rounded-t-2xl rounded-b-xl border-2 p-2 font-display font-bold shadow-[0_4px_0_rgba(0,0,0,0.18)] sm:p-2.5 ${slot.bg}`}
                    >
                      <div className="text-lg sm:text-xl">{slot.medal}</div>
                      <div className="tabular text-xl leading-tight sm:text-2xl">
                        {slot.item.value}
                        {activeTabMeta.unit === '%' ? '%' : ''}
                      </div>
                      <div className="truncate text-[10px] opacity-80 sm:text-[11px]">
                        {activeTabMeta.unit === '%' ? 'aprov.' : activeTabMeta.unit}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div key={slot.rank} />
                )
              )}
            </div>

            {/* Lista mobile nativa (sem scroll horizontal) */}
            <div className="divide-y divide-[var(--border-default)] overflow-hidden rounded-2xl border-2 border-[var(--border-default)] sm:hidden">
              {rows.map((r, idx) => (
                <div
                  key={r.memberId}
                  className="flex items-center gap-2.5 bg-[var(--bg-surface)] px-3 py-2.5"
                >
                  <span className="w-6 shrink-0 text-center font-display tabular text-sm font-bold text-[var(--text-secondary)]">
                    {idx + 1}º
                  </span>
                  <AvatarSVG config={r.avatar} size={34} className="shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-display text-sm font-bold">
                        {r.nickname}
                      </span>
                      <span className="fn-badge fn-badge-neutral shrink-0 !px-1.5 !py-0.5 !text-[10px]">
                        {r.position}
                      </span>
                    </div>
                    <div className="truncate text-[11px] font-bold text-[var(--text-secondary)]">
                      {r.isGuest ? '⚡ Avulso · ' : ''}
                      {r.subtitle} · <strong>{r.badge}</strong>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-display tabular text-lg font-bold leading-none text-[var(--stat-green)]">
                      {r.value}
                      {activeTabMeta.unit === '%' ? '%' : ''}
                    </div>
                    <div className="mt-0.5 text-[10px] font-extrabold text-[var(--text-muted)]">
                      {activeTabMeta.col}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Tabela completa tablet/desktop */}
            <div className="hidden sm:block overflow-x-auto rounded-2xl border-2 border-[var(--border-default)]">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b-2 border-[var(--border-default)] bg-[var(--bg-subtle)] text-left text-[11px] font-black uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="px-3.5 py-2.5">#</th>
                    <th className="px-3.5 py-2.5">Jogador</th>
                    <th className="px-3.5 py-2.5">Posição</th>
                    <th className="px-3.5 py-2.5">Resumo</th>
                    <th className="px-3.5 py-2.5 text-right">{activeTabMeta.col}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, idx) => (
                    <tr
                      key={r.memberId}
                      className="border-b border-[var(--border-default)] font-bold last:border-none hover:bg-[var(--bg-subtle)]"
                    >
                      <td className="px-3.5 py-2.5 font-display tabular text-base">
                        {idx + 1}º
                      </td>
                      <td className="px-3.5 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <AvatarSVG config={r.avatar} size={32} />
                          <div>
                            <div className="font-display text-sm">{r.nickname}</div>
                            {r.isGuest && (
                              <span className="text-[10px] font-extrabold text-[var(--fn-orange-text)]">
                                Avulso
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5">
                        <span className="fn-badge fn-badge-neutral !text-[11px]">
                          {r.position}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
                        {r.subtitle} · <strong>{r.badge}</strong>
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-display tabular text-lg font-bold text-[var(--stat-green)]">
                        {r.value}
                        {activeTabMeta.unit === '%' ? '%' : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
