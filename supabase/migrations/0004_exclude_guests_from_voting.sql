-- ============================================================================
-- FUTNALDOS — Migration 0004: Excluir jogadores avulsos da votação pós-jogo
-- Execute no SQL Editor do Supabase (ou via supabase db push)
-- ============================================================================

drop policy if exists "match_votes_insert_eligible" on public.match_votes;
create policy "match_votes_insert_eligible" on public.match_votes
  for insert with check (
    voter_user_id = auth.uid()
    and exists (
      select 1
      from public.matches m
      join public.teams t on t.id = m.team_id
      join public.match_player_stats mps on mps.match_id = m.id and mps.member_id = nominee_member_id
      join public.team_members nom on nom.id = nominee_member_id
      where m.id = match_id
        and m.status = 'completed'
        and m.voting_status = 'open'
        and public.is_team_member(m.team_id)
        and nom.is_guest = false
        and (category <> 'bagre' or t.bagre_voting_enabled = true)
        and (category = 'bagre' or nom.user_id is distinct from auth.uid())
    )
  );

drop policy if exists "match_votes_update_eligible" on public.match_votes;
create policy "match_votes_update_eligible" on public.match_votes
  for update using (
    voter_user_id = auth.uid()
    and exists (
      select 1 from public.matches m
      where m.id = match_id and m.status = 'completed' and m.voting_status = 'open'
    )
  ) with check (
    voter_user_id = auth.uid()
    and exists (
      select 1
      from public.matches m
      join public.teams t on t.id = m.team_id
      join public.match_player_stats mps on mps.match_id = m.id and mps.member_id = nominee_member_id
      join public.team_members nom on nom.id = nominee_member_id
      where m.id = match_id
        and m.status = 'completed'
        and m.voting_status = 'open'
        and public.is_team_member(m.team_id)
        and nom.is_guest = false
        and (category <> 'bagre' or t.bagre_voting_enabled = true)
        and (category = 'bagre' or nom.user_id is distinct from auth.uid())
    )
  );
