'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { updateVotingStatusAction } from '@/app/actions/matches';
import { castVoteAction } from '@/app/actions/votes';
import { AvatarSVG } from '@/components/ui/AvatarSVG';
import { useToast } from '@/components/ui/ToastProvider';
import type {
  MatchPlayerStatRow,
  MatchRow,
  NormalizedMember,
  UserVoteRow,
  VoteCategory,
  VoteTallyRow,
} from '@/types/database';

interface VotingPanelProps {
  teamId: string;
  match: MatchRow;
  bagreEnabled: boolean;
  isManager: boolean;
  currentUserId: string;
  participants: Array<{ member: NormalizedMember; stat: MatchPlayerStatRow }>;
  tallies: VoteTallyRow[];
  myVotes: UserVoteRow[];
}

const CATEGORIES: Array<{
  id: VoteCategory;
  title: string;
  subtitle: string;
  barColor: string;
  xpLabel: string;
}> = [
  {
    id: 'mvp',
    title: '👑 Craque do Jogo (MVP)',
    subtitle: 'Quem decidiu a partida hoje?',
    barColor: 'var(--fn-gold-500)',
    xpLabel: '+100 XP',
  },
  {
    id: 'garcom',
    title: '🎯 Garçom da Rodada',
    subtitle: 'Quem deu os melhores passes?',
    barColor: 'var(--fn-sky-500)',
    xpLabel: '+60 XP',
  },
  {
    id: 'paredao',
    title: '🛡️ Xerife',
    subtitle: 'Quem mandou na defesa e na marcação hoje?',
    barColor: 'var(--fn-green-500)',
    xpLabel: '+60 XP',
  },
  {
    id: 'bagre',
    title: '🐟 Bagre / Bola Murcha',
    subtitle: 'Voto 100% anônimo: quem chutou pra lua hoje?',
    barColor: 'var(--fn-coral-500)',
    xpLabel: '+10 XP esportiva',
  },
];

export function VotingPanel({
  teamId,
  match,
  bagreEnabled,
  isManager,
  currentUserId,
  participants,
  tallies,
  myVotes,
}: VotingPanelProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  if (match.status !== 'completed') {
    return (
      <div className="fn-card p-6 text-center text-sm font-bold text-[var(--text-secondary)]">
        🗳️ A votação pós-jogo libera assim que a súmula da partida for salva!
      </div>
    );
  }

  const visibleCategories = CATEGORIES.filter(
    (c) => c.id !== 'bagre' || bagreEnabled
  );
  const eligibleParticipants = participants.filter((p) => !p.member.isGuest);
  const eligibleParticipantIds = new Set(eligibleParticipants.map((p) => p.member.id));

  const handleVote = (category: VoteCategory, nomineeMemberId: string, name: string) => {
    if (match.voting_status !== 'open') return;
    startTransition(async () => {
      const res = await castVoteAction({
        teamId,
        matchId: match.id,
        category,
        nomineeMemberId,
      });
      if (!res.ok) {
        toast(res.error ?? 'Erro ao votar', 'coral');
        return;
      }
      toast(
        `🗳️ Voto anônimo registrado em ${name}!`,
        category === 'bagre' ? 'coral' : 'gold'
      );
      router.refresh();
    });
  };

  const handleStatusChange = (votingStatus: 'open' | 'finished') => {
    startTransition(async () => {
      const res = await updateVotingStatusAction({
        teamId,
        matchId: match.id,
        votingStatus,
      });
      if (!res.ok) {
        toast(res.error ?? 'Erro ao atualizar votação', 'coral');
        return;
      }
      toast(
        votingStatus === 'open'
          ? '🗳️ Votação aberta! Avisa no grupo do Zap!'
          : '🏆 Votação encerrada! Prêmios e XP computados!',
        votingStatus === 'open' ? 'sky' : 'gold'
      );
      router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      <div className="fn-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-bold sm:text-xl">🗳️ Prêmios da Rodada</h3>
            <span
              className={`fn-badge fn-badge-wrap ${
                match.voting_status === 'open'
                  ? 'fn-badge-green'
                  : match.voting_status === 'finished'
                  ? 'fn-badge-gold'
                  : 'fn-badge-neutral'
              }`}
            >
              {match.voting_status === 'open'
                ? 'ABERTA · VOTO ANÔNIMO'
                : match.voting_status === 'finished'
                ? 'ENCERRADA · XP CREDITADO'
                : 'FECHADA'}
            </span>
          </div>
          <p className="mt-1 text-xs font-bold text-[var(--text-secondary)]">
            {match.voting_status === 'open'
              ? 'Ninguém vê em quem você votou — a parcial atualiza ao vivo. Somente membros cadastrados que jogaram entram na disputa (avulsos ficam de fora).'
              : match.voting_status === 'finished'
              ? 'Resultado oficial fechado e prêmios somados ao XP e medalhas dos vencedores.'
              : 'O Admin ou Capitão pode abrir a votação pós-jogo quando quiser (somente membros cadastrados concorrem).'}
          </p>
        </div>

        {isManager && (
          <div className="flex w-full gap-2 sm:w-auto">
            {match.voting_status !== 'open' && (
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleStatusChange('open')}
                className="fn-btn fn-btn-sky fn-btn-sm w-full sm:w-auto"
              >
                🔓 Abrir Votação
              </button>
            )}
            {match.voting_status === 'open' && (
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleStatusChange('finished')}
                className="fn-btn fn-btn-gold fn-btn-sm w-full sm:w-auto"
              >
                🏆 Encerrar &amp; Premiar
              </button>
            )}
          </div>
        )}
      </div>

      {match.voting_status !== 'closed' && eligibleParticipants.length === 0 && (
        <div className="fn-card p-6 text-center text-sm font-bold text-[var(--text-secondary)]">
          Nenhum membro cadastrado participou desta partida para concorrer à votação.
        </div>
      )}

      {match.voting_status !== 'closed' && eligibleParticipants.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleCategories.map((cat) => {
            const catTallies = tallies.filter(
              (t) =>
                t.match_id === match.id &&
                t.category === cat.id &&
                eligibleParticipantIds.has(t.nominee_member_id)
            );
            const totalVotes = catTallies.reduce((sum, t) => sum + t.vote_count, 0);
            const myVote = myVotes.find(
              (v) => v.match_id === match.id && v.category === cat.id
            );
            const maxVotes = catTallies.length
              ? Math.max(...catTallies.map((t) => t.vote_count))
              : 0;

            return (
              <div key={cat.id} className="fn-card min-w-0 p-4">
                <div className="mb-3 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="text-base font-bold">{cat.title}</h4>
                    <p className="text-xs font-bold text-[var(--text-secondary)]">
                      {cat.subtitle}
                    </p>
                  </div>
                  <span className="fn-badge fn-badge-neutral shrink-0 !text-[10px]">
                    {cat.xpLabel}
                  </span>
                </div>

                <div className="space-y-2">
                  {eligibleParticipants.map(({ member, stat }) => {
                    const count =
                      catTallies.find((t) => t.nominee_member_id === member.id)
                        ?.vote_count ?? 0;
                    const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                    const isMyPick = myVote?.nominee_member_id === member.id;
                    const isSelfBlocked =
                      cat.id !== 'bagre' && member.userId === currentUserId;
                    const isWinner =
                      match.voting_status === 'finished' &&
                      maxVotes > 0 &&
                      count === maxVotes;

                    return (
                      <button
                        key={member.id}
                        type="button"
                        disabled={
                          isPending ||
                          match.voting_status !== 'open' ||
                          isSelfBlocked
                        }
                        onClick={() => handleVote(cat.id, member.id, member.nickname)}
                        className={`flex w-full items-center gap-3 rounded-2xl border-2 p-2.5 text-left transition-all ${
                          isMyPick
                            ? cat.id === 'bagre'
                              ? 'border-[var(--fn-coral-500)] bg-[var(--fn-coral-100)]'
                              : 'border-[var(--fn-gold-500)] bg-[var(--fn-gold-100)]'
                            : isWinner
                            ? 'border-[var(--fn-green-500)] bg-[var(--fn-green-100)]'
                            : 'border-[var(--border-default)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)]'
                        } disabled:cursor-default`}
                      >
                        <AvatarSVG config={member.avatar} size={36} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-display text-sm font-bold">
                              {member.nickname}
                              {isMyPick ? ' ✓' : ''}
                              {isWinner ? ' 🏆' : ''}
                              {isSelfBlocked ? ' (você)' : ''}
                            </span>
                            <span className="shrink-0 font-mono tabular text-xs font-bold">
                              {pct}% ({count})
                            </span>
                          </div>
                          <div className="text-[11px] font-bold text-[var(--text-muted)]">
                            {stat.goals}G · {stat.assists}A
                            {stat.saves > 0 ? ` · ${stat.saves} def.` : ''}
                          </div>
                          <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-400/25">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{ width: `${pct}%`, background: cat.barColor }}
                            />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
