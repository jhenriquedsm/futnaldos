import Link from 'next/link';
import { getMatchAwardWinners } from '@/lib/domain/xp';
import type {
  MatchPlayerStatRow,
  MatchRow,
  NormalizedMember,
  VoteTallyRow,
} from '@/types/database';

interface MatchCardProps {
  teamId: string;
  match: MatchRow;
  membersById: Map<string, NormalizedMember>;
  stats: MatchPlayerStatRow[];
  tallies: VoteTallyRow[];
}

export function MatchCard({
  teamId,
  match,
  membersById,
  stats,
  tallies,
}: MatchCardProps) {
  const dateStr = new Date(match.played_at).toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  const matchStats = stats.filter((s) => s.match_id === match.id);
  const scorers = matchStats
    .filter((s) => s.goals > 0)
    .map((s) => {
      const m = membersById.get(s.member_id);
      return `${m?.nickname ?? 'Jogador'} (${s.goals})`;
    });

  const winners = getMatchAwardWinners(match, tallies);
  const mvpNames = winners.mvp
    .map((id) => membersById.get(id)?.nickname)
    .filter(Boolean);
  const xerifeNames = winners.paredao
    .map((id) => membersById.get(id)?.nickname)
    .filter(Boolean);
  const bagreNames = winners.bagre
    .map((id) => membersById.get(id)?.nickname)
    .filter(Boolean);

  return (
    <Link
      href={`/t/${teamId}/jogos/${match.id}`}
      className="fn-card fn-card-interactive block overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--border-default)] bg-[var(--bg-subtle)] px-4 py-2.5 text-xs font-extrabold text-[var(--text-secondary)]">
        <div className="flex items-center gap-2">
          <span
            className={`fn-badge !text-[11px] ${
              match.mode === 'racha' ? 'fn-badge-sky' : 'fn-badge-purple'
            }`}
          >
            {match.mode === 'racha' ? '👕 RACHA INTERNO' : '🏟️ CONTRA ADVERSÁRIO'}
          </span>
          {match.status === 'scheduled' && (
            <span className="fn-badge fn-badge-gold !text-[11px]">📅 AGENDADO</span>
          )}
          {match.voting_status === 'open' && (
            <span className="fn-badge fn-badge-green !text-[11px]">🗳️ VOTAÇÃO ABERTA</span>
          )}
        </div>
        <span>
          {dateStr}
          {match.location ? ` · ${match.location}` : ''}
        </span>
      </div>

      <div className="grid grid-cols-3 items-center gap-2 p-4 text-center">
        <div>
          <div className="text-2xl">{match.mode === 'racha' ? '🦺' : '🛡️'}</div>
          <div className="truncate font-display text-sm font-bold">
            {match.team_a_name}
          </div>
        </div>

        <div className="rounded-2xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-2 font-display tabular text-2xl font-bold sm:text-3xl">
          {match.status === 'completed' ? `${match.score_a} × ${match.score_b}` : 'VS'}
        </div>

        <div>
          <div className="text-2xl">{match.mode === 'racha' ? '⚫' : '🦅'}</div>
          <div className="truncate font-display text-sm font-bold">
            {match.team_b_name}
          </div>
        </div>
      </div>

      {match.status === 'completed' && (
        <div className="border-t-2 border-dashed border-[var(--border-default)] px-4 py-3 text-xs font-bold text-[var(--text-secondary)]">
          {scorers.length > 0 && (
            <div className="truncate">
              ⚽ <strong>Gols:</strong> {scorers.join(', ')}
            </div>
          )}
          {(mvpNames.length > 0 || xerifeNames.length > 0 || bagreNames.length > 0) && (
            <div className="mt-2 flex flex-wrap gap-2">
              {mvpNames.length > 0 && (
                <span className="fn-badge fn-badge-gold !text-[11px]">
                  👑 MVP: {mvpNames.join(', ')}
                </span>
              )}
              {xerifeNames.length > 0 && (
                <span className="fn-badge fn-badge-green !text-[11px]">
                  🛡️ Xerife: {xerifeNames.join(', ')}
                </span>
              )}
              {bagreNames.length > 0 && (
                <span className="fn-badge fn-badge-coral !text-[11px]">
                  🐟 Bagre: {bagreNames.join(', ')}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </Link>
  );
}
