import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import {
  computeTeamMemberProfiles,
  type ComputedMemberProfile,
} from '@/lib/domain/compute-team-state';
import { filterNonGuestVoteTallies } from '@/lib/domain/sumula';
import type {
  MatchAttendanceRow,
  MatchPlayerStatRow,
  MatchRow,
  Team,
  TeamMemberRow,
  UserVoteRow,
  VoteTallyRow,
} from '@/types/database';

export interface LoadedTeamContext {
  userId: string;
  team: Team;
  userTeams: Team[];
  myMember: ComputedMemberProfile;
  profiles: ComputedMemberProfile[];
  matches: MatchRow[];
  attendance: MatchAttendanceRow[];
  stats: MatchPlayerStatRow[];
  voteTallies: VoteTallyRow[];
  myVotes: UserVoteRow[];
}

export async function loadTeamContext(teamId: string): Promise<LoadedTeamContext> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const [
    { data: teamData },
    { data: userTeamRows },
    { data: memberRows },
    { data: matchRows },
    { data: talliesData },
  ] = await Promise.all([
    supabase.from('teams').select('*').eq('id', teamId).single(),
    supabase
      .from('team_members')
      .select('team:teams(*)')
      .eq('user_id', user.id)
      .is('left_at', null),
    supabase
      .from('team_members')
      .select('*, profile:profiles(*)')
      .eq('team_id', teamId)
      .order('joined_at', { ascending: true }),
    supabase
      .from('matches')
      .select('*')
      .eq('team_id', teamId)
      .order('played_at', { ascending: false }),
    supabase.rpc('get_team_vote_tallies', { p_team_id: teamId }),
  ]);

  if (!teamData) {
    redirect('/times');
  }

  const matches = (matchRows ?? []) as MatchRow[];
  const matchIds = matches.map((m) => m.id);

  let attendance: MatchAttendanceRow[] = [];
  let stats: MatchPlayerStatRow[] = [];
  let myVotes: UserVoteRow[] = [];

  if (matchIds.length > 0) {
    const [{ data: attRows }, { data: statRows }, { data: voteRows }] =
      await Promise.all([
        supabase.from('match_attendance').select('*').in('match_id', matchIds),
        supabase.from('match_player_stats').select('*').in('match_id', matchIds),
        supabase
          .from('match_votes')
          .select('match_id, category, nominee_member_id')
          .eq('voter_user_id', user.id)
          .in('match_id', matchIds),
      ]);
    attendance = (attRows ?? []) as MatchAttendanceRow[];
    stats = (statRows ?? []) as MatchPlayerStatRow[];
    myVotes = (voteRows ?? []) as UserVoteRow[];
  }

  const normalizedMemberRows: TeamMemberRow[] = (memberRows ?? []).map((row) => ({
    ...(row as TeamMemberRow),
    profile: Array.isArray(row.profile) ? row.profile[0] : row.profile,
  }));

  const rawVoteTallies: VoteTallyRow[] = ((talliesData ?? []) as Array<{
    match_id: string;
    category: VoteTallyRow['category'];
    nominee_member_id: string;
    vote_count: number | string;
  }>).map((t) => ({
    match_id: t.match_id,
    category: t.category,
    nominee_member_id: t.nominee_member_id,
    vote_count: Number(t.vote_count),
  }));

  const voteTallies = filterNonGuestVoteTallies(rawVoteTallies, normalizedMemberRows);

  const profiles = computeTeamMemberProfiles(
    normalizedMemberRows,
    matches,
    stats,
    voteTallies
  );

  const myMember = profiles.find(
    (p) => p.member.userId === user.id && p.member.isActive
  );

  if (!myMember) {
    redirect('/times');
  }

  const userTeams = (userTeamRows ?? [])
    .map((r) => (Array.isArray(r.team) ? r.team[0] : r.team) as Team | null)
    .filter((t): t is Team => Boolean(t));

  return {
    userId: user.id,
    team: teamData as Team,
    userTeams,
    myMember,
    profiles,
    matches,
    attendance,
    stats,
    voteTallies,
    myVotes,
  };
}
