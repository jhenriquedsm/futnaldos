import type { MatchPlayerStatRow, MatchRow, PlayerPosition } from '@/types/database';
import { getMemberMatchOutcome } from './xp';

export interface PlayerCardAttributes {
  FIN: number;
  PAS: number;
  DRI: number;
  DEF: number;
  FIS: number;
}

export interface PlayerRatingInput {
  position: PlayerPosition;
  matchesPlayed: number;
  wins: number;
  goals: number;
  assists: number;
  saves: number;
  cleanSheets: number;
  mvpCount: number;
  currentStreak: number;
}

export interface PlayerRatingResult {
  overall: number;
  attributes: PlayerCardAttributes;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

const POSITION_WEIGHTS: Record<
  PlayerPosition,
  Record<keyof PlayerCardAttributes, number>
> = {
  ATA: { FIN: 0.35, PAS: 0.15, DRI: 0.25, DEF: 0.05, FIS: 0.2 },
  MEI: { FIN: 0.2, PAS: 0.32, DRI: 0.25, DEF: 0.08, FIS: 0.15 },
  LAT: { FIN: 0.08, PAS: 0.22, DRI: 0.15, DEF: 0.3, FIS: 0.25 },
  ZAG: { FIN: 0.08, PAS: 0.15, DRI: 0.12, DEF: 0.4, FIS: 0.25 },
  GOL: { FIN: 0.04, PAS: 0.12, DRI: 0.1, DEF: 0.54, FIS: 0.2 },
  CORINGA: { FIN: 0.2, PAS: 0.2, DRI: 0.2, DEF: 0.2, FIS: 0.2 },
};

export function computePlayerCardRatings(input: PlayerRatingInput): PlayerRatingResult {
  if (input.matchesPlayed <= 0) {
    return {
      overall: 65,
      attributes: { FIN: 65, PAS: 65, DRI: 65, DEF: 65, FIS: 65 },
    };
  }

  const n = input.matchesPlayed;
  const goalsPerGame = input.goals / n;
  const assistsPerGame = input.assists / n;
  const savesPerGame = input.saves / n;
  const winRate = input.wins / n;
  const mvpRate = input.mvpCount / n;
  const cleanSheetRate = input.cleanSheets / n;

  const FIN = clamp(60 + Math.min(39, goalsPerGame * 22), 60, 99);
  const PAS = clamp(60 + Math.min(39, assistsPerGame * 26), 60, 99);
  const DRI = clamp(
    60 + Math.min(28, (goalsPerGame + assistsPerGame) * 14) + Math.min(11, mvpRate * 25),
    60,
    99
  );
  const defPositionBonus =
    input.position === 'GOL' || input.position === 'ZAG'
      ? 8
      : input.position === 'LAT'
      ? 5
      : 0;
  const DEF = clamp(
    55 +
      defPositionBonus +
      Math.min(22, savesPerGame * 4) +
      Math.min(14, cleanSheetRate * 22) +
      Math.min(12, winRate * 14),
    55,
    99
  );
  const FIS = clamp(
    60 + Math.min(24, n * 2.2) + Math.min(15, input.currentStreak * 2.5),
    60,
    99
  );

  const weights = POSITION_WEIGHTS[input.position] ?? POSITION_WEIGHTS.CORINGA;
  const weighted =
    FIN * weights.FIN +
    PAS * weights.PAS +
    DRI * weights.DRI +
    DEF * weights.DEF +
    FIS * weights.FIS;

  return {
    overall: clamp(weighted, 60, 99),
    attributes: { FIN, PAS, DRI, DEF, FIS },
  };
}

export type AchievementKey =
  | 'hat_trick'
  | 'invicto_5'
  | 'rei_assistencia'
  | 'fominha'
  | 'craque_3x'
  | 'muralha';

export interface AchievementStatus {
  key: AchievementKey;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  count: number;
  progressLabel: string;
}

export function computeMemberAchievements(params: {
  memberId: string;
  completedMatches: MatchRow[];
  memberStats: MatchPlayerStatRow[];
  bestStreak: number;
  mvpCount: number;
}): AchievementStatus[] {
  const { completedMatches, memberStats, bestStreak, mvpCount } = params;

  const statsByMatch = new Map<string, MatchPlayerStatRow>();
  for (const s of memberStats) {
    statsByMatch.set(s.match_id, s);
  }

  const sortedCompleted = [...completedMatches]
    .filter((m) => m.status === 'completed')
    .sort((a, b) => new Date(a.played_at).getTime() - new Date(b.played_at).getTime());

  let hatTricks = 0;
  let totalAssists = 0;
  let muralhaGames = 0;
  let unbeatenRun = 0;
  let maxUnbeatenRun = 0;

  for (const m of sortedCompleted) {
    const stat = statsByMatch.get(m.id);
    if (!stat) continue;

    if (stat.goals >= 3) hatTricks += 1;
    totalAssists += stat.assists;
    if (stat.clean_sheet || stat.saves >= 8) muralhaGames += 1;

    const outcome = getMemberMatchOutcome(m, stat.side);
    if (outcome === 'win' || outcome === 'draw') {
      unbeatenRun += 1;
      if (unbeatenRun > maxUnbeatenRun) maxUnbeatenRun = unbeatenRun;
    } else {
      unbeatenRun = 0;
    }
  }

  return [
    {
      key: 'hat_trick',
      title: 'Hat-Trick',
      description: 'Marque 3 gols em um único jogo',
      icon: '🎩',
      unlocked: hatTricks >= 1,
      count: hatTricks,
      progressLabel: hatTricks >= 1 ? `Desbloqueada · ${hatTricks}x` : '0 / 1 jogo',
    },
    {
      key: 'invicto_5',
      title: 'Invicto 5 Jogos',
      description: '5 partidas seguidas sem perder',
      icon: '🛡️',
      unlocked: maxUnbeatenRun >= 5,
      count: maxUnbeatenRun,
      progressLabel:
        maxUnbeatenRun >= 5 ? `Desbloqueada · ${maxUnbeatenRun} jogos` : `${maxUnbeatenRun} / 5 jogos`,
    },
    {
      key: 'rei_assistencia',
      title: 'Rei da Assistência',
      description: 'Alcance 10 assistências no time',
      icon: '🎯',
      unlocked: totalAssists >= 10,
      count: totalAssists,
      progressLabel:
        totalAssists >= 10 ? `Desbloqueada · ${totalAssists} ass` : `${totalAssists} / 10 ass`,
    },
    {
      key: 'fominha',
      title: 'Fominha de Presença',
      description: 'Jogue 6 partidas seguidas do grupo',
      icon: '🔥',
      unlocked: bestStreak >= 6,
      count: bestStreak,
      progressLabel:
        bestStreak >= 6 ? `Desbloqueada · ${bestStreak}x` : `${bestStreak} / 6 seguidos`,
    },
    {
      key: 'craque_3x',
      title: 'Craque Nato',
      description: 'Eleito MVP em 3 rodadas',
      icon: '👑',
      unlocked: mvpCount >= 3,
      count: mvpCount,
      progressLabel: mvpCount >= 3 ? `Desbloqueada · ${mvpCount}x` : `${mvpCount} / 3 MVPs`,
    },
    {
      key: 'muralha',
      title: 'Muralha',
      description: '3 jogos sem sofrer gol ou 8+ defesas',
      icon: '🧱',
      unlocked: muralhaGames >= 3,
      count: muralhaGames,
      progressLabel:
        muralhaGames >= 3 ? `Desbloqueada · ${muralhaGames}x` : `${muralhaGames} / 3 jogos`,
    },
  ];
}
