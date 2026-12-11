'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import type { ActionResult } from './auth';

const voteSchema = z.object({
  teamId: z.string().uuid(),
  matchId: z.string().uuid(),
  category: z.enum(['mvp', 'garcom', 'paredao', 'bagre']),
  nomineeMemberId: z.string().uuid(),
});

export async function castVoteAction(
  input: z.infer<typeof voteSchema>
): Promise<ActionResult> {
  const parsed = voteSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: 'Dados de voto inválidos' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Faça login para votar' };

  const { error } = await supabase.from('match_votes').upsert(
    {
      match_id: parsed.data.matchId,
      voter_user_id: user.id,
      category: parsed.data.category,
      nominee_member_id: parsed.data.nomineeMemberId,
    },
    { onConflict: 'match_id,voter_user_id,category' }
  );

  if (error) {
    return {
      ok: false,
      error:
        'Não foi possível registrar seu voto (verifique se a votação está aberta e se não é autovoto positivo).',
    };
  }

  revalidatePath(`/t/${parsed.data.teamId}`);
  revalidatePath(`/t/${parsed.data.teamId}/jogos/${parsed.data.matchId}`);
  return { ok: true };
}
