import {
  DEFAULT_AVATAR_CONFIG,
  type MatchPlayerStatRow,
  type MatchRow,
  type NormalizedMember,
  type TeamMemberRow,
  type VoteCategory,
  type VoteTallyRow,
} from '@/types/database';
import {
  computeMemberAchievements,
  computePlayerCardRatings,
  type AchievementStatus,
  type PlayerCardAttributes,
} from './player-card';
import { computeMemberXpAndStreak, getMemberMatchOutcome, type LeagueInfo } from './xp';

export interface ComputedMemberProfile {
  member: NormalizedMember;
  matchesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  goals: number;
  assists: number;
  ownGoals: number;
  saves: number;
  cleanSheets: number;
  totalXp: number;
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  league: LeagueInfo;
  currentStreak: number;
  bestStreak: number;
  awards: Record<VoteCategory, number>;
  overall: number;
  attributes: PlayerCardAttributes;
  achievements: AchievementStatus[];
}

export function normalizeMember(row: TeamMemberRow): NormalizedMember {
  const isGuest = row.is_guest;
  const displayName = isGuest
    ? row.guest_name || 'Convidado'
    : row.profile?.display_name || 'Jogador';
  const nickname = isGuest
    ? row.guest_name || 'Avulso'
    : row.profile?.nickname || displayName;
  const position = isGuest
    ? row.guest_position || 'CORINGA'
    : row.profile?.position || 'MEI';
  const avatar = isGuest
    ? row.guest_avatar_config || { ...DEFAULT_AVATAR_CONFIG, bg: '#FF9600' }
    : row.profile?.avatar_config || DEFAULT_AVATAR_CONFIG;

  return {
    id: row.id,
    teamId: row.team_id,
    userId: row.user_id,
    role: row.role,
    isGuest,
    isActive: row.left_at === null,
    displayName,
    nickname,
    position,
    avatar,
    joinedAt: row.joined_at,
    leftAt: row.left_at,
  };
}

export function computeTeamMemberProfiles(
  members: TeamMemberRow[],
  matches: MatchRow[],
  stats: MatchPlayerStatRow[],
  tallies: VoteTallyRow[]
): ComputedMemberProfile[] {
  const completedMatches = matches.filter((m) => m.status === 'completed');
  const completedById = new Map(completedMatches.map((m) => [m.id, m]));

  return members.map((row) => {
    const member = normalizeMember(row);
    const memberStats = stats.filter(
      (s) => s.member_id === member.id && completedById.has(s.match_id)
    );

    let wins = 0;
    let draws = 0;
    let losses = 0;
    let goals = 0;
    let assists = 0;
    let ownGoals = 0;
    let saves = 0;
    let cleanSheets = 0;

    for (const s of memberStats) {
      const m = completedById.get(s.match_id)!;
      const outcome = getMemberMatchOutcome(m, s.side);
      if (outcome === 'win') wins += 1;
      else if (outcome === 'draw') draws += 1;
      else losses += 1;

      goals += s.goals;
      assists += s.assists;
      ownGoals += s.own_goals;
      saves += s.saves;
      if (s.clean_sheet) cleanSheets += 1;
    }

    const xp = computeMemberXpAndStreak(member.id, completedMatches, stats, tallies);
    const rating = computePlayerCardRatings({
      position: member.position,
      matchesPlayed: memberStats.length,
      wins,
      goals,
      assists,
      saves,
      cleanSheets,
      mvpCount: xp.awards.mvp,
      garcomCount: xp.awards.garcom,
      xerifeCount: xp.awards.paredao,
    });
    const achievements = computeMemberAchievements({
      memberId: member.id,
      completedMatches,
      memberStats,
      bestStreak: xp.bestStreak,
      mvpCount: xp.awards.mvp,
    });

    return {
      member,
      matchesPlayed: memberStats.length,
      wins,
      draws,
      losses,
      goals,
      assists,
      ownGoals,
      saves,
      cleanSheets,
      ...xp,
      overall: rating.overall,
      attributes: rating.attributes,
      achievements,
    };
  });
}
