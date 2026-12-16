'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import type { ActionResult } from './auth';

const profileSchema = z.object({
  displayName: z.string().min(2, 'Nome precisa ter pelo menos 2 letras').max(50),
  nickname: z.string().min(2, 'Apelido precisa ter pelo menos 2 letras').max(24),
  position: z.enum(['GOL', 'ZAG', 'LAT', 'MEI', 'ATA', 'CORINGA']),
  avatarConfig: z.object({
    bg: z.string(),
    skin: z.string(),
    hair: z.string(),
    hairStyle: z.enum(['classic', 'bald']).optional().default('classic'),
    headSize: z.enum(['normal', 'chefenaldo']).optional().default('normal'),
    beard: z.boolean().optional().default(false),
    shirt: z.string(),
    accessory: z.enum([
      'none',
      'crown',
      'headband',
      'gloves',
      'glasses',
      'cangaceiro',
      'cap',
      'bagre_hat',
      'halo',
      'headphones',
    ]),
  }),
});

export async function updateMyProfile(
  input: z.input<typeof profileSchema>
): Promise<ActionResult> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, error: 'Faça login para salvar seu perfil.' };

  const { error } = await supabase
    .from('profiles')
    .update({
      display_name: parsed.data.displayName.trim(),
      nickname: parsed.data.nickname.trim(),
      position: parsed.data.position,
      avatar_config: parsed.data.avatarConfig,
      onboarding_completed: true,
      updated_at: new Date().toISOString(),
    })
    .eq('id', user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath('/perfil');
  revalidatePath('/times');
  return { ok: true };
}
