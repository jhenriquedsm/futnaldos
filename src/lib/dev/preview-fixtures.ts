import {
  computeTeamMemberProfiles,
  type ComputedMemberProfile,
} from '@/lib/domain/compute-team-state';
import type {
  AvatarConfig,
  MatchAttendanceRow,
  MatchPlayerStatRow,
  MatchRow,
  PlayerPosition,
  Profile,
  Team,
  TeamMemberRow,
  UserVoteRow,
  VoteTallyRow,
} from '@/types/database';

export const PREVIEW_SCREENS = [
  'home',
  'home-empty',
  'rankings',
  'elenco',
  'jogos',
  'jogo',
  'times',
  'perfil',
  'login',
] as const;

export type PreviewScreenId = (typeof PREVIEW_SCREENS)[number];

export function isDevPreviewAllowed(
  nodeEnv: string | undefined = process.env.NODE_ENV
): boolean {
  return nodeEnv !== 'production';
}

export interface PreviewDataset {
  team: Team;
  userTeams: Team[];
  userProfile: Profile;
  myMember: ComputedMemberProfile;
  profiles: ComputedMemberProfile[];
  matches: MatchRow[];
  scheduledMatch: MatchRow;
  overdueMatch: MatchRow;
  completedMatch: MatchRow;
  attendance: MatchAttendanceRow[];
  stats: MatchPlayerStatRow[];
  voteTallies: VoteTallyRow[];
  myVotes: UserVoteRow[];
}

function makeProfile(
  id: string,
  displayName: string,
  nickname: string,
  position: PlayerPosition,
  avatar: AvatarConfig
): Profile {
  return {
    id,
    display_name: displayName,
    nickname,
    position,
    avatar_config: avatar,
    onboarding_completed: true,
    created_at: '2026-10-01T12:00:00Z',
    updated_at: '2026-12-15T12:00:00Z',
  };
}

export function buildPreviewData(): PreviewDataset {
  const team: Team = {
    id: 'preview-team-1',
    name: 'FutNaldos',
    crest_config: { primary: '#58CC02', accent: '#FFC800', icon: '⚽' },
    schedule_label: 'Terça, Quarta e Sexta · 20:00',
    invite_code: 'FUT-CAS6',
    bagre_voting_enabled: true,
    created_by: 'u-1',
    created_at: '2026-10-01T12:00:00Z',
  };

  const secondTeam: Team = {
    id: 'preview-team-2',
    name: 'Pelada de Domingo na Arena Sul',
    crest_config: { primary: '#1CB0F6', accent: '#FFC800', icon: '⚡' },
    schedule_label: 'Todo Domingo · 09:00',
    invite_code: 'FUT-9021',
    bagre_voting_enabled: true,
    created_by: 'u-2',
    created_at: '2026-11-01T12:00:00Z',
  };

  const rawProfiles: Profile[] = [
    makeProfile('u-1', 'Henrique Silva', 'Chefenaldo', 'ATA', {
      bg: '#58CC02',
      skin: '#F2C19B',
      hair: '#1E293B',
      hairStyle: 'classic',
      headSize: 'chefenaldo',
      beard: true,
      shirt: '#58CC02',
      accessory: 'crown',
    }),
    makeProfile('u-2', 'Ronaldo Ferreira', 'Ronaldinho da Quarta FC', 'MEI', {
      bg: '#1CB0F6',
      skin: '#C68642',
      hair: '#0F172A',
      hairStyle: 'classic',
      headSize: 'normal',
      beard: true,
      shirt: '#1CB0F6',
      accessory: 'headband',
    }),
    makeProfile('u-3', 'Lucas Moura', 'Muralha', 'GOL', {
      bg: '#FFC800',
      skin: '#E0AC69',
      hair: '#78350F',
      hairStyle: 'bald',
      headSize: 'normal',
      beard: true,
      shirt: '#1E293B',
      accessory: 'gloves',
    }),
    makeProfile('u-4', 'Diego Costa', 'Xerifão', 'ZAG', {
      bg: '#A855F7',
      skin: '#8D5524',
      hair: '#1E293B',
      hairStyle: 'classic',
      headSize: 'normal',
      beard: false,
      shirt: '#A855F7',
      accessory: 'glasses',
    }),
    makeProfile('u-5', 'Rafael Souza', 'Canhotinha', 'LAT', {
      bg: '#FF9600',
      skin: '#F5CBA7',
      hair: '#D97706',
      hairStyle: 'classic',
      headSize: 'normal',
      beard: false,
      shirt: '#FFC800',
      accessory: 'cap',
    }),
    makeProfile('u-6', 'Gabriel Alves', 'GabiGol do Bairro', 'ATA', {
      bg: '#FF4B4B',
      skin: '#E0AC69',
      hair: '#1E293B',
      hairStyle: 'classic',
      headSize: 'normal',
      beard: true,
      shirt: '#FF4B4B',
      accessory: 'headphones',
    }),
    makeProfile('u-7', 'Matheus Lima', 'Coringaço', 'CORINGA', {
      bg: '#1CB0F6',
      skin: '#C68642',
      hair: '#64748B',
      hairStyle: 'classic',
      headSize: 'normal',
      beard: false,
      shirt: '#58CC02',
      accessory: 'cangaceiro',
    }),
    makeProfile('u-8', 'Bruno Santos', 'Perna de Pau', 'ZAG', {
      bg: '#58CC02',
      skin: '#F2C19B',
      hair: '#1E293B',
      hairStyle: 'bald',
      headSize: 'normal',
      beard: false,
      shirt: '#1CB0F6',
      accessory: 'bagre_hat',
    }),
  ];

  const memberRows: TeamMemberRow[] = [
    ...rawProfiles.map((prof, idx): TeamMemberRow => ({
      id: `m-${idx + 1}`,
      team_id: team.id,
      user_id: prof.id,
      role: idx === 0 ? 'admin' : idx === 1 ? 'captain' : 'player',
      is_guest: false,
      guest_name: null,
      guest_position: null,
      guest_avatar_config: null,
      joined_at: `2026-10-0${idx + 1}T12:00:00Z`,
      left_at: null,
      profile: prof,
    })),
    {
      id: 'm-guest-1',
      team_id: team.id,
      user_id: null,
      role: 'player',
      is_guest: true,
      guest_name: 'Pedrinho Avulso',
      guest_position: 'ATA',
      guest_avatar_config: {
        bg: '#FF9600',
        skin: '#F2C19B',
        hair: '#1E293B',
        shirt: '#FF9600',
        accessory: 'none',
      },
      joined_at: '2026-12-10T12:00:00Z',
      left_at: null,
      profile: null,
    },
  ];

  const scheduledMatch: MatchRow = {
    id: 'match-upcoming',
    team_id: team.id,
    mode: 'racha',
    status: 'scheduled',
    played_at: '2027-01-20T23:00:00Z',
    location: 'Arena Society FutNaldos — Quadra 2',
    team_a_name: 'Time Coletes Amarelos',
    team_b_name: 'Sem Colete Futebol Clube',
    score_a: 0,
    score_b: 0,
    voting_status: 'closed',
    created_by: 'u-1',
    created_at: '2026-12-16T12:00:00Z',
  };

  const overdueMatch: MatchRow = {
    id: 'match-overdue',
    team_id: team.id,
    mode: 'adversario',
    status: 'scheduled',
    played_at: '2026-11-28T23:00:00Z',
    location: 'Quadra do Bairro',
    team_a_name: 'FutNaldos',
    team_b_name: 'Unidos da Vila Norte',
    score_a: 0,
    score_b: 0,
    voting_status: 'closed',
    created_by: 'u-1',
    created_at: '2026-11-20T12:00:00Z',
  };

  const completedMatch: MatchRow = {
    id: 'match-completed-1',
    team_id: team.id,
    mode: 'racha',
    status: 'completed',
    played_at: '2026-12-15T23:00:00Z',
    location: 'Arena Society FutNaldos',
    team_a_name: 'Time Coletes',
    team_b_name: 'Sem Colete',
    score_a: 10,
    score_b: 8,
    voting_status: 'open',
    created_by: 'u-1',
    created_at: '2026-12-15T12:00:00Z',
  };

  const completedMatch2: MatchRow = {
    id: 'match-completed-2',
    team_id: team.id,
    mode: 'racha',
    status: 'completed',
    played_at: '2026-12-08T23:00:00Z',
    location: 'Arena Society FutNaldos',
    team_a_name: 'Time Coletes',
    team_b_name: 'Sem Colete',
    score_a: 6,
    score_b: 4,
    voting_status: 'finished',
    created_by: 'u-1',
    created_at: '2026-12-08T12:00:00Z',
  };

  const completedMatch3: MatchRow = {
    id: 'match-completed-3',
    team_id: team.id,
    mode: 'racha',
    status: 'completed',
    played_at: '2026-12-01T23:00:00Z',
    location: 'Arena Society FutNaldos',
    team_a_name: 'Time Coletes',
    team_b_name: 'Sem Colete',
    score_a: 5,
    score_b: 3,
    voting_status: 'finished',
    created_by: 'u-1',
    created_at: '2026-12-01T12:00:00Z',
  };

  const matches: MatchRow[] = [
    scheduledMatch,
    completedMatch,
    completedMatch2,
    completedMatch3,
    overdueMatch,
  ];

  const attendance: MatchAttendanceRow[] = [
    { match_id: scheduledMatch.id, member_id: 'm-1', status: 'yes', assigned_side: 'A', updated_at: '2026-12-17T12:00:00Z' },
    { match_id: scheduledMatch.id, member_id: 'm-2', status: 'yes', assigned_side: 'B', updated_at: '2026-12-17T12:00:00Z' },
    { match_id: scheduledMatch.id, member_id: 'm-3', status: 'yes', assigned_side: 'A', updated_at: '2026-12-17T12:00:00Z' },
    { match_id: scheduledMatch.id, member_id: 'm-4', status: 'yes', assigned_side: 'B', updated_at: '2026-12-17T12:00:00Z' },
    { match_id: scheduledMatch.id, member_id: 'm-5', status: 'yes', assigned_side: 'A', updated_at: '2026-12-17T12:00:00Z' },
    { match_id: scheduledMatch.id, member_id: 'm-6', status: 'yes', assigned_side: 'B', updated_at: '2026-12-17T12:00:00Z' },
    { match_id: scheduledMatch.id, member_id: 'm-7', status: 'maybe', assigned_side: null, updated_at: '2026-12-17T12:00:00Z' },
    { match_id: scheduledMatch.id, member_id: 'm-8', status: 'no', assigned_side: null, updated_at: '2026-12-17T12:00:00Z' },
  ];

  const stats: MatchPlayerStatRow[] = [
    // Match 1 (10 x 8, 7 scorers to stress-test MatchCard width!)
    { id: 'st-1', match_id: completedMatch.id, member_id: 'm-1', side: 'A', goals: 3, assists: 2, own_goals: 0, saves: 0, clean_sheet: false },
    { id: 'st-2', match_id: completedMatch.id, member_id: 'm-3', side: 'A', goals: 1, assists: 0, own_goals: 0, saves: 5, clean_sheet: false },
    { id: 'st-3', match_id: completedMatch.id, member_id: 'm-5', side: 'A', goals: 3, assists: 1, own_goals: 0, saves: 0, clean_sheet: false },
    { id: 'st-4', match_id: completedMatch.id, member_id: 'm-7', side: 'A', goals: 3, assists: 2, own_goals: 0, saves: 0, clean_sheet: false },
    { id: 'st-5', match_id: completedMatch.id, member_id: 'm-2', side: 'B', goals: 3, assists: 3, own_goals: 0, saves: 0, clean_sheet: false },
    { id: 'st-6', match_id: completedMatch.id, member_id: 'm-4', side: 'B', goals: 1, assists: 1, own_goals: 0, saves: 2, clean_sheet: false },
    { id: 'st-7', match_id: completedMatch.id, member_id: 'm-6', side: 'B', goals: 2, assists: 0, own_goals: 0, saves: 0, clean_sheet: false },
    { id: 'st-8', match_id: completedMatch.id, member_id: 'm-guest-1', side: 'B', goals: 2, assists: 1, own_goals: 0, saves: 0, clean_sheet: false },

    // Match 2 (6 x 4)
    { id: 'st-9', match_id: completedMatch2.id, member_id: 'm-1', side: 'A', goals: 2, assists: 1, own_goals: 0, saves: 0, clean_sheet: false },
    { id: 'st-10', match_id: completedMatch2.id, member_id: 'm-4', side: 'A', goals: 2, assists: 1, own_goals: 0, saves: 1, clean_sheet: false },
    { id: 'st-11', match_id: completedMatch2.id, member_id: 'm-5', side: 'A', goals: 2, assists: 2, own_goals: 0, saves: 0, clean_sheet: false },
    { id: 'st-12', match_id: completedMatch2.id, member_id: 'm-2', side: 'B', goals: 2, assists: 1, own_goals: 0, saves: 0, clean_sheet: false },
    { id: 'st-13', match_id: completedMatch2.id, member_id: 'm-6', side: 'B', goals: 2, assists: 0, own_goals: 0, saves: 0, clean_sheet: false },
    { id: 'st-14', match_id: completedMatch2.id, member_id: 'm-8', side: 'B', goals: 0, assists: 0, own_goals: 0, saves: 0, clean_sheet: false },

    // Match 3 (5 x 3)
    { id: 'st-15', match_id: completedMatch3.id, member_id: 'm-1', side: 'A', goals: 3, assists: 0, own_goals: 0, saves: 0, clean_sheet: false },
    { id: 'st-16', match_id: completedMatch3.id, member_id: 'm-3', side: 'A', goals: 0, assists: 1, own_goals: 0, saves: 6, clean_sheet: false },
    { id: 'st-17', match_id: completedMatch3.id, member_id: 'm-7', side: 'A', goals: 2, assists: 1, own_goals: 0, saves: 0, clean_sheet: false },
    { id: 'st-18', match_id: completedMatch3.id, member_id: 'm-2', side: 'B', goals: 1, assists: 2, own_goals: 0, saves: 0, clean_sheet: false },
    { id: 'st-19', match_id: completedMatch3.id, member_id: 'm-4', side: 'B', goals: 1, assists: 0, own_goals: 0, saves: 0, clean_sheet: false },
    { id: 'st-20', match_id: completedMatch3.id, member_id: 'm-6', side: 'B', goals: 1, assists: 0, own_goals: 0, saves: 0, clean_sheet: false },
  ];

  const voteTallies: VoteTallyRow[] = [
    // Match 1 open votes
    { match_id: completedMatch.id, category: 'mvp', nominee_member_id: 'm-1', vote_count: 3 },
    { match_id: completedMatch.id, category: 'mvp', nominee_member_id: 'm-2', vote_count: 3 },
    { match_id: completedMatch.id, category: 'garcom', nominee_member_id: 'm-2', vote_count: 4 },
    { match_id: completedMatch.id, category: 'paredao', nominee_member_id: 'm-4', vote_count: 3 },
    { match_id: completedMatch.id, category: 'bagre', nominee_member_id: 'm-6', vote_count: 2 },

    // Match 2 finished votes (tied winners to stress-test MatchCard badges!)
    { match_id: completedMatch2.id, category: 'mvp', nominee_member_id: 'm-1', vote_count: 4 },
    { match_id: completedMatch2.id, category: 'mvp', nominee_member_id: 'm-2', vote_count: 4 },
    { match_id: completedMatch2.id, category: 'paredao', nominee_member_id: 'm-4', vote_count: 3 },
    { match_id: completedMatch2.id, category: 'bagre', nominee_member_id: 'm-8', vote_count: 5 },

    // Match 3 finished votes
    { match_id: completedMatch3.id, category: 'mvp', nominee_member_id: 'm-1', vote_count: 5 },
    { match_id: completedMatch3.id, category: 'paredao', nominee_member_id: 'm-3', vote_count: 4 },
  ];

  const myVotes: UserVoteRow[] = [
    { match_id: completedMatch.id, category: 'mvp', nominee_member_id: 'm-2' },
    { match_id: completedMatch.id, category: 'paredao', nominee_member_id: 'm-4' },
  ];

  const profiles = computeTeamMemberProfiles(
    memberRows,
    matches,
    stats,
    voteTallies
  );

  const myMember = profiles.find((p) => p.member.id === 'm-1') ?? profiles[0];

  return {
    team,
    userTeams: [team, secondTeam],
    userProfile: rawProfiles[0],
    myMember,
    profiles,
    matches,
    scheduledMatch,
    overdueMatch,
    completedMatch,
    attendance,
    stats,
    voteTallies,
    myVotes,
  };
}
