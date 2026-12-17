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
      join public.match_player_stats mps
        on mps.match_id = m.id and mps.member_id = match_votes.nominee_member_id
      join public.team_members nom
        on nom.id = match_votes.nominee_member_id and nom.team_id = m.team_id
      where m.id = match_votes.match_id
        and m.status = 'completed'
        and m.voting_status = 'open'
        and public.is_team_member(m.team_id)
        and nom.is_guest = false
        and (match_votes.category <> 'bagre' or t.bagre_voting_enabled = true)
        and (match_votes.category = 'bagre' or nom.user_id is distinct from auth.uid())
    )
  );

drop policy if exists "match_votes_update_eligible" on public.match_votes;
create policy "match_votes_update_eligible" on public.match_votes
  for update using (
    voter_user_id = auth.uid()
    and exists (
      select 1 from public.matches m
      where m.id = match_votes.match_id
        and m.status = 'completed'
        and m.voting_status = 'open'
    )
  ) with check (
    voter_user_id = auth.uid()
    and exists (
      select 1
      from public.matches m
      join public.teams t on t.id = m.team_id
      join public.match_player_stats mps
        on mps.match_id = m.id and mps.member_id = match_votes.nominee_member_id
      join public.team_members nom
        on nom.id = match_votes.nominee_member_id and nom.team_id = m.team_id
      where m.id = match_votes.match_id
        and m.status = 'completed'
        and m.voting_status = 'open'
        and public.is_team_member(m.team_id)
        and nom.is_guest = false
        and (match_votes.category <> 'bagre' or t.bagre_voting_enabled = true)
        and (match_votes.category = 'bagre' or nom.user_id is distinct from auth.uid())
    )
  );

create or replace function public.get_team_vote_tallies(p_team_id uuid)
returns table (
  match_id uuid,
  category public.vote_category,
  nominee_member_id uuid,
  vote_count bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_team_member(p_team_id) then
    raise exception 'Acesso negado ao time';
  end if;

  return query
  select
    mv.match_id,
    mv.category,
    mv.nominee_member_id,
    count(*)::bigint as vote_count
  from public.match_votes mv
  join public.matches m on m.id = mv.match_id
  join public.team_members nom on nom.id = mv.nominee_member_id
  where m.team_id = p_team_id
    and nom.is_guest = false
  group by mv.match_id, mv.category, mv.nominee_member_id;
end;
$$;
