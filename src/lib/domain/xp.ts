import type {
  CardRarity,
  LeagueId,
  MatchPlayerStatRow,
  MatchRow,
  VoteCategory,
  VoteTallyRow,
} from '@/types/database';

export interface LeagueInfo {
  id: LeagueId;
  label: string;
  rarity: CardRarity;
  minXp: number;
  maxXp: number | null;
  icon: string;
}

export const LEAGUES: LeagueInfo[] = [
  { id: 'varzea', label: 'Várzea', rarity: 'common', minXp: 0, maxXp: 499, icon: '🌱' },
  { id: 'serie_c', label: 'Série C', rarity: 'rare', minXp: 500, maxXp: 1499, icon: '🥉' },
  { id: 'serie_b', label: 'Série B', rarity: 'rare', minXp: 1500, maxXp: 2999, icon: '🥈' },
  { id: 'serie_a', label: 'Série A', rarity: 'epic', minXp: 3000, maxXp: 5999, icon: '🥇' },
  { id: 'lenda', label: 'Lenda', rarity: 'legend', minXp: 6000, maxXp: null, icon: '👑' },
];

export const XP_PER_LEVEL = 200;

export const AWARD_XP: Record<VoteCategory, number> = {
  mvp: 100,
  garcom: 60,
  paredao: 60,
  bagre: 10,
};

export function getLeagueFromXp(totalXp: number): LeagueInfo {
  const safeXp = Math.max(0, totalXp);
  for (let i = LEAGUES.length - 1; i >= 0; i--) {
    if (safeXp >= LEAGUES[i].minXp) {
      return LEAGUES[i];
    }
  }
  return LEAGUES[0];
}

export function getLevelFromXp(totalXp: number): {
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
} {
  const safeXp = Math.max(0, Math.floor(totalXp));
  return {
    level: Math.floor(safeXp / XP_PER_LEVEL) + 1,
    xpIntoLevel: safeXp % XP_PER_LEVEL,
    xpForNextLevel: XP_PER_LEVEL,
  };
}

export function getMatchAwardWinners(
  match: MatchRow,
  tallies: VoteTallyRow[]
): Record<VoteCategory, string[]> {
  const winners: Record<VoteCategory, string[]> = {
    mvp: [],
    garcom: [],
    paredao: [],
    bagre: [],
  };

  if (match.voting_status !== 'finished') {
    return winners;
  }

  const matchTallies = tallies.filter((t) => t.match_id === match.id && t.vote_count > 0);
  const categories: VoteCategory[] = ['mvp', 'garcom', 'paredao', 'bagre'];

  for (const cat of categories) {
    const catTallies = matchTallies.filter((t) => t.category === cat);
    if (catTallies.length === 0) continue;
    const maxVotes = Math.max(...catTallies.map((t) => t.vote_count));
    winners[cat] = catTallies
      .filter((t) => t.vote_count === maxVotes)
      .map((t) => t.nominee_member_id);
  }

  return winners;
}

export function getMemberMatchOutcome(
  match: MatchRow,
  side: 'A' | 'B'
): 'win' | 'draw' | 'loss' {
  const myScore = side === 'A' ? match.score_a : match.score_b;
  const oppScore = side === 'A' ? match.score_b : match.score_a;
  if (myScore > oppScore) return 'win';
  if (myScore < oppScore) return 'loss';
  return 'draw';
}

export interface MemberXpResult {
  totalXp: number;
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  league: LeagueInfo;
  currentStreak: number;
  bestStreak: number;
  awards: Record<VoteCategory, number>;
}

export function computeMemberXpAndStreak(
  memberId: string,
  allMatches: MatchRow[],
  allStats: MatchPlayerStatRow[],
  allTallies: VoteTallyRow[]
): MemberXpResult {
  const completedMatches = allMatches
    .filter((m) => m.status === 'completed')
    .sort((a, b) => new Date(a.played_at).getTime() - new Date(b.played_at).getTime());

  const statsByMatch = new Map<string, MatchPlayerStatRow>();
  for (const s of allStats) {
    if (s.member_id === memberId) {
      statsByMatch.set(s.match_id, s);
    }
  }

  let totalXp = 0;
  let runningStreak = 0;
  let bestStreak = 0;
  const awards: Record<VoteCategory, number> = {
    mvp: 0,
    garcom: 0,
    paredao: 0,
    bagre: 0,
  };

  for (const match of completedMatches) {
    const stat = statsByMatch.get(match.id);
    if (!stat) {
      runningStreak = 0;
      continue;
    }

    runningStreak += 1;
    if (runningStreak > bestStreak) {
      bestStreak = runningStreak;
    }

    let matchXp = 40; // presence
    const outcome = getMemberMatchOutcome(match, stat.side);
    if (outcome === 'win') matchXp += 40;
    else if (outcome === 'draw') matchXp += 15;

    matchXp += stat.goals * 50;
    matchXp += stat.assists * 35;
    matchXp -= stat.own_goals * 15;
    matchXp += Math.min(40, stat.saves * 5);
    if (stat.clean_sheet) matchXp += 30;

    const winners = getMatchAwardWinners(match, allTallies);
    for (const cat of ['mvp', 'garcom', 'paredao', 'bagre'] as VoteCategory[]) {
      if (winners[cat].includes(memberId)) {
        awards[cat] += 1;
        matchXp += AWARD_XP[cat];
      }
    }

    matchXp = Math.max(0, matchXp);
    if (runningStreak >= 3) {
      matchXp = Math.round(matchXp * 1.2);
    }

    totalXp += matchXp;
  }

  const levelInfo = getLevelFromXp(totalXp);
  return {
    totalXp,
    ...levelInfo,
    league: getLeagueFromXp(totalXp),
    currentStreak: runningStreak,
    bestStreak,
    awards,
  };
}
