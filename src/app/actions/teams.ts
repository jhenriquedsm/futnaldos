'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import type { ActionResult } from './auth';

const createTeamSchema = z.object({
  name: z.string().min(2, 'Nome do time precisa ter pelo menos 2 letras').max(48),
  scheduleLabel: z.string().min(2).max(60),
  bagreVotingEnabled: z.boolean(),
  crestConfig: z.object({
    primary: z.string(),
    accent: z.string(),
    icon: z.string(),
  }),
});

export async function createTeamAction(
  input: z.infer<typeof createTeamSchema>
): Promise<ActionResult<{ teamId: string }>> {
  const parsed = createTeamSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos' };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('create_team_with_admin', {
    p_name: parsed.data.name,
    p_schedule_label: parsed.data.scheduleLabel,
    p_crest_config: parsed.data.crestConfig,
    p_bagre_enabled: parsed.data.bagreVotingEnabled,
  });

  if (error || !data) {
    return { ok: false, error: error?.message ?? 'Erro ao criar time' };
  }

  revalidatePath('/times');
  return { ok: true, data: { teamId: data.id as string } };
}

export async function joinTeamByCodeAction(
  rawCode: string
): Promise<ActionResult<{ teamId: string }>> {
  const code = rawCode.trim().toUpperCase();
  if (code.length < 4) {
    return { ok: false, error: 'Digite um código de convite válido (ex: FUT-9482)' };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('join_team_by_code', { p_code: code });

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? 'Código de convite não encontrado',
    };
  }

  revalidatePath('/times');
  return { ok: true, data: { teamId: data as string } };
}

const addGuestSchema = z.object({
  teamId: z.string().uuid(),
  guestName: z.string().min(2, 'Nome do convidado precisa ter pelo menos 2 letras').max(36),
  guestPosition: z.enum(['GOL', 'ZAG', 'LAT', 'MEI', 'ATA', 'CORINGA']),
});

export async function addGuestMemberAction(
  input: z.infer<typeof addGuestSchema>
): Promise<ActionResult> {
  const parsed = addGuestSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos' };
  }

  const supabase = await createClient();
  const { error } = await supabase.from('team_members').insert({
    team_id: parsed.data.teamId,
    is_guest: true,
    user_id: null,
    role: 'player',
    guest_name: parsed.data.guestName.trim(),
    guest_position: parsed.data.guestPosition,
    guest_avatar_config: {
      bg: '#FF9600',
      skin: '#E0AC69',
      hair: '#1E293B',
      shirt: '#334155',
      accessory: 'none',
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath(`/t/${parsed.data.teamId}/elenco`);
  revalidatePath(`/t/${parsed.data.teamId}/jogos`);
  return { ok: true };
}

export async function updateMemberRoleAction(input: {
  teamId: string;
  memberId: string;
  role: 'admin' | 'captain' | 'player';
}): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from('team_members')
    .update({ role: input.role })
    .eq('id', input.memberId)
    .eq('team_id', input.teamId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath(`/t/${input.teamId}/elenco`);
  return { ok: true };
}

export async function removeOrLeaveMemberAction(input: {
  teamId: string;
  memberId: string;
}): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc('leave_or_remove_member', {
    p_team_id: input.teamId,
    p_member_id: input.memberId,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath(`/t/${input.teamId}/elenco`);
  revalidatePath('/times');
  return { ok: true };
}

export async function toggleBagreVotingAction(input: {
  teamId: string;
  enabled: boolean;
}): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from('teams')
    .update({ bagre_voting_enabled: input.enabled })
    .eq('id', input.teamId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath(`/t/${input.teamId}/elenco`);
  revalidatePath(`/t/${input.teamId}/jogos`);
  return { ok: true };
}
