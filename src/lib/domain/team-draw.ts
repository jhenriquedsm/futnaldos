import type { MatchMode, MatchSide, PlayerPosition } from '@/types/database';

export interface DrawCandidate {
  memberId: string;
  name: string;
  position: PlayerPosition;
  overall: number;
}

export interface BalancedDrawResult {
  teamA: DrawCandidate[];
  teamB: DrawCandidate[];
  avgA: number;
  avgB: number;
}

export function drawBalancedTeams(
  candidates: DrawCandidate[],
  options: { jitter?: number } = {}
): BalancedDrawResult {
  const jitter = options.jitter ?? 4;

  const withSortKey = (list: DrawCandidate[]) =>
    list
      .map((p) => ({
        player: p,
        key: p.overall + (jitter > 0 ? (Math.random() * 2 - 1) * jitter : 0),
      }))
      .sort((a, b) => b.key - a.key)
      .map((x) => x.player);

  const gks = withSortKey(candidates.filter((c) => c.position === 'GOL'));
  const field = withSortKey(candidates.filter((c) => c.position !== 'GOL'));

  const teamA: DrawCandidate[] = [];
  const teamB: DrawCandidate[] = [];
  let sumA = 0;
  let sumB = 0;

  const maxPerSide = Math.ceil(candidates.length / 2);

  const assign = (player: DrawCandidate, forceAlternating = false) => {
    const canA = teamA.length < maxPerSide;
    const canB = teamB.length < maxPerSide;

    if (!canB) {
      teamA.push(player);
      sumA += player.overall;
      return;
    }
    if (!canA) {
      teamB.push(player);
      sumB += player.overall;
      return;
    }

    if (forceAlternating) {
      if (teamA.length <= teamB.length) {
        teamA.push(player);
        sumA += player.overall;
      } else {
        teamB.push(player);
        sumB += player.overall;
      }
      return;
    }

    // Keep sizes balanced within 1 at the end while minimizing OVR difference
    if (teamA.length < teamB.length && teamB.length >= maxPerSide) {
      teamA.push(player);
      sumA += player.overall;
    } else if (teamB.length < teamA.length && teamA.length >= maxPerSide) {
      teamB.push(player);
      sumB += player.overall;
    } else if (sumA <= sumB) {
      teamA.push(player);
      sumA += player.overall;
    } else {
      teamB.push(player);
      sumB += player.overall;
    }
  };

  for (const gk of gks) {
    assign(gk, true);
  }
  for (const player of field) {
    assign(player, false);
  }

  return {
    teamA,
    teamB,
    avgA: teamA.length ? Number((sumA / teamA.length).toFixed(1)) : 0,
    avgB: teamB.length ? Number((sumB / teamB.length).toFixed(1)) : 0,
  };
}

export function calculateMatchScoreFromStats(
  mode: MatchMode,
  stats: Array<{ side: MatchSide; goals: number; own_goals: number }>,
  manualOpponentGoals = 0
): { scoreA: number; scoreB: number } {
  let scoreA = 0;
  let scoreB = 0;

  if (mode === 'racha') {
    for (const s of stats) {
      if (s.side === 'A') {
        scoreA += s.goals;
        scoreB += s.own_goals;
      } else {
        scoreB += s.goals;
        scoreA += s.own_goals;
      }
    }
  } else {
    for (const s of stats) {
      scoreA += s.goals;
      scoreB += s.own_goals;
    }
    scoreB += Math.max(0, manualOpponentGoals);
  }

  return { scoreA, scoreB };
}
