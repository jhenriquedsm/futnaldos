-- ============================================================================
-- FUTNALDOS — Migration 0003: Restringir exclusão de partidas apenas para Admins
-- Execute no SQL Editor do Supabase (ou via supabase db push)
-- ============================================================================

drop policy if exists "matches_delete_manager" on public.matches;
drop policy if exists "matches_delete_admin" on public.matches;

create policy "matches_delete_admin" on public.matches
  for delete using (public.is_team_admin(team_id));
