export type PlayerPosition = 'GOL' | 'ZAG' | 'LAT' | 'MEI' | 'ATA' | 'CORINGA';
export type TeamRole = 'admin' | 'captain' | 'player';
export type MatchMode = 'racha' | 'adversario';
export type MatchStatus = 'scheduled' | 'completed';
export type VotingStatus = 'closed' | 'open' | 'finished';
export type AttendanceStatus = 'yes' | 'maybe' | 'no';
export type MatchSide = 'A' | 'B';
export type VoteCategory = 'mvp' | 'garcom' | 'paredao' | 'bagre';
export type CardRarity = 'common' | 'rare' | 'epic' | 'legend';
export type LeagueId = 'varzea' | 'serie_c' | 'serie_b' | 'serie_a' | 'lenda';

export type AvatarHairStyle = 'classic' | 'bald';
export type AvatarHeadSize = 'normal' | 'chefenaldo';
export type AvatarAccessory =
  | 'none'
  | 'crown'
  | 'headband'
  | 'gloves'
  | 'glasses'
  | 'cangaceiro'
  | 'cap'
  | 'bagre_hat'
  | 'halo'
  | 'headphones';

export interface AvatarConfig {
  bg: string;
  skin: string;
  hair: string;
  hairStyle?: AvatarHairStyle;
  headSize?: AvatarHeadSize;
  beard?: boolean;
  shirt: string;
  accessory: AvatarAccessory;
}

export interface CrestConfig {
  primary: string;
  accent: string;
  icon: string;
}

export interface Profile {
  id: string;
  display_name: string;
  nickname: string;
  position: PlayerPosition;
  avatar_config: AvatarConfig;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface Team {
  id: string;
  name: string;
  crest_config: CrestConfig;
  schedule_label: string;
  invite_code: string;
  bagre_voting_enabled: boolean;
  created_by: string;
  created_at: string;
}

export interface TeamMemberRow {
  id: string;
  team_id: string;
  user_id: string | null;
  role: TeamRole;
  is_guest: boolean;
  guest_name: string | null;
  guest_position: PlayerPosition | null;
  guest_avatar_config: AvatarConfig | null;
  joined_at: string;
  left_at: string | null;
  profile?: Profile | null;
}

export interface NormalizedMember {
  id: string;
  teamId: string;
  userId: string | null;
  role: TeamRole;
  isGuest: boolean;
  isActive: boolean;
  displayName: string;
  nickname: string;
  position: PlayerPosition;
  avatar: AvatarConfig;
  joinedAt: string;
  leftAt: string | null;
}

export interface MatchRow {
  id: string;
  team_id: string;
  mode: MatchMode;
  status: MatchStatus;
  played_at: string;
  location: string;
  team_a_name: string;
  team_b_name: string;
  score_a: number;
  score_b: number;
  voting_status: VotingStatus;
  created_by: string;
  created_at: string;
}

export interface MatchAttendanceRow {
  match_id: string;
  member_id: string;
  status: AttendanceStatus;
  assigned_side: MatchSide | null;
  updated_at: string;
}

export interface MatchPlayerStatRow {
  id: string;
  match_id: string;
  member_id: string;
  side: MatchSide;
  goals: number;
  assists: number;
  own_goals: number;
  saves: number;
  clean_sheet: boolean;
}

export interface VoteTallyRow {
  match_id: string;
  category: VoteCategory;
  nominee_member_id: string;
  vote_count: number;
}

export interface UserVoteRow {
  match_id: string;
  category: VoteCategory;
  nominee_member_id: string;
}

export const DEFAULT_AVATAR_CONFIG: Required<AvatarConfig> = {
  bg: '#1CB0F6',
  skin: '#F2C19B',
  hair: '#1E293B',
  hairStyle: 'classic',
  headSize: 'normal',
  beard: false,
  shirt: '#58CC02',
  accessory: 'none',
};

export const DEFAULT_CREST_CONFIG: CrestConfig = {
  primary: '#58CC02',
  accent: '#FFC800',
  icon: '⚽',
};
