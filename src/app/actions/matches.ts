'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { calculateMatchScoreFromStats } from '@/lib/domain/team-draw';
import { resolveVotingStatusAfterSumulaSave } from '@/lib/domain/sumula';
import type { VotingStatus } from '@/types/database';
import type { ActionResult } from './auth';

const createMatchSchema = z.object({
  teamId: z.string().uuid(),
  mode: z.enum(['racha', 'adversario']),
  playedAt: z.string().min(4),
  location: z.string().max(80),
  teamAName: z.string().min(1).max(40),
  teamBName: z.string().min(1).max(40),
});

export async function createMatchAction(
  input: z.infer<typeof createMatchSchema>
): Promise<ActionResult<{ matchId: string }>> {
  const parsed = createMatchSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Usuário não autenticado' };

  const { data, error } = await supabase
    .from('matches')
    .insert({
      team_id: parsed.data.teamId,
      mode: parsed.data.mode,
      status: 'scheduled',
      played_at: new Date(parsed.data.playedAt).toISOString(),
      location: parsed.data.location.trim(),
      team_a_name: parsed.data.teamAName.trim(),
      team_b_name: parsed.data.teamBName.trim(),
      created_by: user.id,
    })
    .select('id')
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? 'Erro ao criar partida' };
  }

  revalidatePath(`/t/${parsed.data.teamId}`);
  revalidatePath(`/t/${parsed.data.teamId}/jogos`);
  return { ok: true, data: { matchId: data.id as string } };
}

export async function setAttendanceAction(input: {
  teamId: string;
  matchId: string;
  memberId: string;
  status: 'yes' | 'maybe' | 'no';
}): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from('match_attendance').upsert(
    {
      match_id: input.matchId,
      member_id: input.memberId,
      status: input.status,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'match_id,member_id' }
  );

  if (error) return { ok: false, error: error.message };

  revalidatePath(`/t/${input.teamId}`);
  revalidatePath(`/t/${input.teamId}/jogos`);
  revalidatePath(`/t/${input.teamId}/jogos/${input.matchId}`);
  return { ok: true };
}

export async function saveBalancedDrawAction(input: {
  teamId: string;
  matchId: string;
  assignments: Array<{ memberId: string; side: 'A' | 'B' }>;
}): Promise<ActionResult> {
  const supabase = await createClient();

  const rows = input.assignments.map((a) => ({
    match_id: input.matchId,
    member_id: a.memberId,
    status: 'yes' as const,
    assigned_side: a.side,
    updated_at: new Date().toISOString(),
  }));

  const { error } = await supabase
    .from('match_attendance')
    .upsert(rows, { onConflict: 'match_id,member_id' });

  if (error) return { ok: false, error: error.message };

  revalidatePath(`/t/${input.teamId}/jogos`);
  revalidatePath(`/t/${input.teamId}/jogos/${input.matchId}`);
  return { ok: true };
}

const sumulaStatSchema = z.object({
  memberId: z.string().uuid(),
  side: z.enum(['A', 'B']),
  goals: z.number().int().min(0).max(50),
  assists: z.number().int().min(0).max(50),
  ownGoals: z.number().int().min(0).max(20),
  saves: z.number().int().min(0).max(100),
  cleanSheet: z.boolean(),
});

const saveSumulaSchema = z.object({
  teamId: z.string().uuid(),
  matchId: z.string().uuid(),
  mode: z.enum(['racha', 'adversario']),
  teamAName: z.string().min(1).max(40),
  teamBName: z.string().min(1).max(40),
  manualOpponentGoals: z.number().int().min(0).max(50),
  openVoting: z.boolean(),
  stats: z.array(sumulaStatSchema).min(1, 'Selecione pelo menos 1 jogador na súmula'),
});

export async function saveSumulaAction(
  input: z.infer<typeof saveSumulaSchema>
): Promise<ActionResult> {
  const parsed = saveSumulaSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos' };
  }

  const supabase = await createClient();
  const { teamId, matchId, mode, teamAName, teamBName, manualOpponentGoals, openVoting, stats } =
    parsed.data;

  const { data: existingMatch, error: matchErr } = await supabase
    .from('matches')
    .select('voting_status')
    .eq('id', matchId)
    .eq('team_id', teamId)
    .maybeSingle();

  if (matchErr) return { ok: false, error: matchErr.message };
  if (!existingMatch) return { ok: false, error: 'Partida não encontrada' };

  const nextVotingStatus = resolveVotingStatusAfterSumulaSave(
    existingMatch.voting_status as VotingStatus,
    openVoting
  );

  const { scoreA, scoreB } = calculateMatchScoreFromStats(
    mode,
    stats.map((s) => ({ side: s.side, goals: s.goals, own_goals: s.ownGoals })),
    manualOpponentGoals
  );

  // Replace match_player_stats cleanly for this match
  const { error: delErr } = await supabase
    .from('match_player_stats')
    .delete()
    .eq('match_id', matchId);

  if (delErr) return { ok: false, error: delErr.message };

  const statRows = stats.map((s) => ({
    match_id: matchId,
    member_id: s.memberId,
    side: mode === 'adversario' ? ('A' as const) : s.side,
    goals: s.goals,
    assists: s.assists,
    own_goals: s.ownGoals,
    saves: s.saves,
    clean_sheet: s.cleanSheet,
  }));

  const { error: insErr } = await supabase.from('match_player_stats').insert(statRows);
  if (insErr) return { ok: false, error: insErr.message };

  const { error: updErr } = await supabase
    .from('matches')
    .update({
      mode,
      team_a_name: teamAName.trim(),
      team_b_name: teamBName.trim(),
      score_a: scoreA,
      score_b: scoreB,
      status: 'completed',
      voting_status: nextVotingStatus,
    })
    .eq('id', matchId)
    .eq('team_id', teamId);

  if (updErr) return { ok: false, error: updErr.message };

  revalidatePath(`/t/${teamId}`);
  revalidatePath(`/t/${teamId}/jogos`);
  revalidatePath(`/t/${teamId}/jogos/${matchId}`);
  revalidatePath(`/t/${teamId}/rankings`);
  revalidatePath(`/t/${teamId}/elenco`);
  return { ok: true };
}

export async function updateVotingStatusAction(input: {
  teamId: string;
  matchId: string;
  votingStatus: 'closed' | 'open' | 'finished';
}): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from('matches')
    .update({ voting_status: input.votingStatus })
    .eq('id', input.matchId)
    .eq('team_id', input.teamId);

  if (error) return { ok: false, error: error.message };

  revalidatePath(`/t/${input.teamId}`);
  revalidatePath(`/t/${input.teamId}/jogos/${input.matchId}`);
  revalidatePath(`/t/${input.teamId}/rankings`);
  revalidatePath(`/t/${input.teamId}/elenco`);
  return { ok: true };
}

const deleteMatchSchema = z.object({
  teamId: z.string().uuid(),
  matchId: z.string().uuid(),
});

export async function deleteMatchAction(
  input: z.infer<typeof deleteMatchSchema>
): Promise<ActionResult> {
  const parsed = deleteMatchSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Usuário não autenticado' };

  const { teamId, matchId } = parsed.data;

  const { data: membership, error: memberErr } = await supabase
    .from('team_members')
    .select('id, role')
    .eq('team_id', teamId)
    .eq('user_id', user.id)
    .is('left_at', null)
    .maybeSingle();

  if (memberErr) return { ok: false, error: memberErr.message };
  if (!membership || membership.role !== 'admin') {
    return { ok: false, error: 'Apenas Admins podem excluir partidas' };
  }

  const { data: deleted, error: delErr } = await supabase
    .from('matches')
    .delete()
    .eq('id', matchId)
    .eq('team_id', teamId)
    .select('id')
    .maybeSingle();

  if (delErr) return { ok: false, error: delErr.message };
  if (!deleted) {
    return { ok: false, error: 'Partida não encontrada ou já excluída' };
  }

  revalidatePath(`/t/${teamId}`);
  revalidatePath(`/t/${teamId}/jogos`);
  revalidatePath(`/t/${teamId}/rankings`);
  revalidatePath(`/t/${teamId}/elenco`);
  return { ok: true };
}
