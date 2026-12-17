import type { MatchPlayerStatRow, MatchRow } from '@/types/database';
import type { ComputedMemberProfile } from './compute-team-state';
import { getMemberMatchOutcome } from './xp';

export type RankingTabKey =
  | 'artilheiros'
  | 'garcons'
  | 'mvp'
  | 'aproveitamento'
  | 'xerife';

export interface RankingEntry {
  memberId: string;
  displayName: string;
  nickname: string;
  position: ComputedMemberProfile['member']['position'];
  avatar: ComputedMemberProfile['member']['avatar'];
  isGuest: boolean;
  value: number;
  subtitle: string;
  badge: string;
}

export type RankingsResult = Record<RankingTabKey, RankingEntry[]>;

export function computeRankings(
  profiles: ComputedMemberProfile[],
  options: { includeGuests?: boolean } = {}
): RankingsResult {
  const { includeGuests = false } = options;

  const eligible = profiles.filter(
    (p) => p.member.isActive && (includeGuests || !p.member.isGuest)
  );

  const toBase = (p: ComputedMemberProfile) => ({
    memberId: p.member.id,
    displayName: p.member.displayName,
    nickname: p.member.nickname,
    position: p.member.position,
    avatar: p.member.avatar,
    isGuest: p.member.isGuest,
  });

  const artilheiros = [...eligible]
    .sort(
      (a, b) =>
        b.goals - a.goals ||
        a.matchesPlayed - b.matchesPlayed ||
        b.assists - a.assists
    )
    .map((p) => ({
      ...toBase(p),
      value: p.goals,
      subtitle: `${p.matchesPlayed} jogos · ${
        p.matchesPlayed > 0 ? (p.goals / p.matchesPlayed).toFixed(2) : '0.00'
      }/j`,
      badge: p.goals >= 10 ? '🔥 Artilheiro' : p.league.label,
    }));

  const garcons = [...eligible]
    .sort((a, b) => b.assists - a.assists || b.goals - a.goals)
    .map((p) => ({
      ...toBase(p),
      value: p.assists,
      subtitle: `${p.matchesPlayed} jogos · ${p.goals} gols`,
      badge: p.assists >= 8 ? '🎯 Garçom' : p.league.label,
    }));

  const mvp = [...eligible]
    .sort((a, b) => b.totalXp - a.totalXp || b.awards.mvp - a.awards.mvp)
    .map((p) => ({
      ...toBase(p),
      value: p.totalXp,
      subtitle: `NV ${p.level} · ${p.awards.mvp}x Craque`,
      badge: `${p.league.icon} ${p.league.label}`,
    }));

  const aproveitamento = [...eligible]
    .filter((p) => p.matchesPlayed >= 3)
    .map((p) => {
      const pct = Math.round(((p.wins * 3 + p.draws) / (p.matchesPlayed * 3)) * 100);
      return { p, pct };
    })
    .sort((a, b) => b.pct - a.pct || b.p.wins - a.p.wins)
    .map(({ p, pct }) => ({
      ...toBase(p),
      value: pct,
      subtitle: `${p.wins}V · ${p.draws}E · ${p.losses}D`,
      badge: pct >= 70 ? '🔥 Pé Quente' : pct >= 50 ? '⚡ Sólido' : '💪 Guerreiro',
    }));

  const xerife = [...eligible]
    .filter((p) => p.awards.paredao > 0)
    .sort(
      (a, b) =>
        b.awards.paredao - a.awards.paredao ||
        b.cleanSheets - a.cleanSheets ||
        b.matchesPlayed - a.matchesPlayed
    )
    .map((p) => ({
      ...toBase(p),
      value: p.awards.paredao,
      subtitle: `${p.matchesPlayed} jogos · ${p.cleanSheets} sem sofrer gol`,
      badge: p.awards.paredao >= 3 ? '🛡️ Xerifão' : '🛡️ Xerife',
    }));

  return { artilheiros, garcons, mvp, aproveitamento, xerife };
}

export interface HeadToHeadResult {
  totalMatches: number;
  winsA: number;
  winsB: number;
  draws: number;
  goalsA: number;
  goalsB: number;
  freguesSide: 'A' | 'B' | null;
  tag: string;
}

export function computeHeadToHead(
  memberAId: string,
  memberBId: string,
  matches: MatchRow[],
  stats: MatchPlayerStatRow[]
): HeadToHeadResult {
  if (!memberAId || !memberBId || memberAId === memberBId) {
    return {
      totalMatches: 0,
      winsA: 0,
      winsB: 0,
      draws: 0,
      goalsA: 0,
      goalsB: 0,
      freguesSide: null,
      tag: 'Selecione dois jogadores diferentes',
    };
  }

  const rachaCompleted = matches.filter(
    (m) => m.status === 'completed' && m.mode === 'racha'
  );

  let totalMatches = 0;
  let winsA = 0;
  let winsB = 0;
  let draws = 0;
  let goalsA = 0;
  let goalsB = 0;

  for (const m of rachaCompleted) {
    const statA = stats.find((s) => s.match_id === m.id && s.member_id === memberAId);
    const statB = stats.find((s) => s.match_id === m.id && s.member_id === memberBId);
    if (!statA || !statB || statA.side === statB.side) continue;

    totalMatches += 1;
    goalsA += statA.goals;
    goalsB += statB.goals;

    const outcomeA = getMemberMatchOutcome(m, statA.side);
    if (outcomeA === 'win') winsA += 1;
    else if (outcomeA === 'loss') winsB += 1;
    else draws += 1;
  }

  let freguesSide: 'A' | 'B' | null = null;
  let tag = '⚖️ Clássico equilibrado!';

  if (totalMatches === 0) {
    tag = '🤝 Ainda não jogaram em lados opostos';
  } else if (winsA - winsB >= 3) {
    freguesSide = 'B';
    tag = '🔥 Freguês oficial identificado!';
  } else if (winsB - winsA >= 3) {
    freguesSide = 'A';
    tag = '🔥 Freguês oficial identificado!';
  }

  return { totalMatches, winsA, winsB, draws, goalsA, goalsB, freguesSide, tag };
}
