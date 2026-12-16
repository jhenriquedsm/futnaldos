# Match Admin Management (Delete, Multi-Schedule & Post-Match Súmula) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Permitir que Admins excluam partidas com segurança, exibir corretamente múltiplos jogos agendados/pendentes sem travar em jogos antigos (como dia 15 bloqueando dia 16), e tornar simples adicionar membros cadastrados do time à súmula de jogos já ocorridos preservando votações encerradas.

**Architecture:** Toda a regra de classificação de jogos agendados (`match-schedule.ts`) e estado/regras da súmula (`sumula.ts`) vive em módulos de domínio puros cobertos por Vitest. A exclusão é protegida em 3 camadas (RLS `is_team_admin` via migration `0003`, verificação explícita de `admin` na Server Action `deleteMatchAction`, e confirmação em 2 passos em `DeleteMatchButton.tsx`). As páginas Home, Jogos, Detalhe do Jogo e `SumulaEditor` consomem esses módulos puros e actions sem lógica duplicada.

**Tech Stack:** Next.js 15 (App Router, Server Actions), React 19, TypeScript, Tailwind CSS, Supabase (PostgreSQL + RLS), Zod, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-16-match-admin-management-design.md`

## Global Constraints

- Migration incremental e idempotente em `supabase/migrations/0003_admin_delete_matches.sql` (não editar `0001_initial_schema.sql`).
- Exclusão de partidas permitida **apenas** para membros ativos (`left_at IS NULL`) com `role = 'admin'` no time (nunca `captain` ou `player`).
- Janela de tolerância de atraso fixa em `OVERDUE_GRACE_MS = 4 * 60 * 60 * 1000` (4 horas) em relação a `now`, independente de fuso horário do servidor.
- Todos os textos da interface em português (PT-BR), mantendo as classes do design system (`fn-card`, `fn-btn`, `fn-badge`, `fn-input`).
- `npm test`, `npm run lint` e `npm run build` devem passar sem erros ao final.

## Review Focus

1. **Capitão ou jogador tenta chamar `deleteMatchAction` diretamente:** deve falhar com `"Apenas Admins podem excluir partidas"` sem executar `DELETE` em `matches` (coberto na Task 3).
2. **Admin tenta excluir `matchId` inexistente ou de outro time:** `deleteMatchAction` deve retornar `{ ok: false, error: 'Partida não encontrada ou já excluída' }` em vez de sucesso silencioso (coberto na Task 3).
3. **Editar súmula de jogo concluído com `voting_status === 'finished'` sem marcar reabertura:** `saveSumulaAction` deve manter `voting_status = 'finished'` para não apagar prêmios de MVP/Garçom/Paredão/Bagre (coberto nas Tasks 2 e 3).
4. **Jogo antigo do dia 15 ainda `scheduled` + jogo de hoje (dia 16) agendado ou recém-iniciado há menos de 4h:** dia 16 deve ser escolhido como `featuredMatch` (`featuredIsOverdue: false`) e dia 15 deve permanecer visível em `overdue` e `secondaryScheduled` (coberto na Task 1).
5. **Novo membro do elenco aparece após `router.refresh()` ou admin busca com acentos/maiúsculas na súmula:** `mergeMissingMembersIntoSumulaRows` adiciona apenas membros faltantes sem sobrescrever edições em andamento, e `filterAvailableSumulaMembers` faz busca normalizada por apelido, nome ou posição (coberto na Task 2).

---

### Task 1: Módulo de Domínio de Agenda Multi-Jogos (`match-schedule.ts`)

**Files:**
- Create: `src/lib/domain/match-schedule.ts`
- Test: `src/lib/domain/match-schedule.test.ts`

**Interfaces:**
- Consumes: `MatchRow` from `@/types/database`
- Produces:
  - `OVERDUE_GRACE_MS: number` (`4 * 60 * 60 * 1000`)
  - `export interface ScheduledMatchPartition { upcoming: MatchRow[]; overdue: MatchRow[]; featuredMatch: MatchRow | null; featuredIsOverdue: boolean; secondaryScheduled: Array<{ match: MatchRow; isOverdue: boolean }>; pendingOtherCount: number; }`
  - `export function isScheduledMatchOverdue(match: Pick<MatchRow, 'played_at'>, now?: Date): boolean`
  - `export function partitionScheduledMatches(matches: MatchRow[], now?: Date): ScheduledMatchPartition`

- [ ] **Step 1: Write the failing tests in `src/lib/domain/match-schedule.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import {
  OVERDUE_GRACE_MS,
  isScheduledMatchOverdue,
  partitionScheduledMatches,
} from './match-schedule';
import type { MatchRow } from '@/types/database';

function makeMatch(overrides: Partial<MatchRow> & { id: string; played_at: string }): MatchRow {
  return {
    team_id: 'team-1',
    mode: 'racha',
    status: 'scheduled',
    location: 'Arena',
    team_a_name: 'Time Coletes',
    team_b_name: 'Sem Colete',
    score_a: 0,
    score_b: 0,
    voting_status: 'closed',
    created_by: 'user-1',
    created_at: '2026-12-01T12:00:00Z',
    ...overrides,
  };
}

describe('match-schedule', () => {
  const now = new Date('2026-12-16T16:45:00Z'); // 13:45 BRT

  it('prioritizes today match (day 16) over unclosed past match (day 15) and keeps day 15 visible', () => {
    const day15 = makeMatch({ id: 'm-15', played_at: '2026-12-15T23:00:00Z' });
    const day16 = makeMatch({ id: 'm-16', played_at: '2026-12-16T23:00:00Z' });
    const done = makeMatch({ id: 'm-done', status: 'completed', played_at: '2026-12-10T23:00:00Z' });

    const res = partitionScheduledMatches([day15, day16, done], now);

    expect(res.featuredMatch?.id).toBe('m-16');
    expect(res.featuredIsOverdue).toBe(false);
    expect(res.upcoming.map((m) => m.id)).toEqual(['m-16']);
    expect(res.overdue.map((m) => m.id)).toEqual(['m-15']);
    expect(res.secondaryScheduled).toEqual([{ match: day15, isOverdue: true }]);
    expect(res.pendingOtherCount).toBe(1);
  });

  it('treats a match within the 4-hour grace window as upcoming and older than 4h as overdue', () => {
    const insideGrace = makeMatch({
      id: 'm-recent',
      played_at: new Date(now.getTime() - OVERDUE_GRACE_MS + 60_000).toISOString(),
    });
    const outsideGrace = makeMatch({
      id: 'm-old',
      played_at: new Date(now.getTime() - OVERDUE_GRACE_MS - 60_000).toISOString(),
    });

    expect(isScheduledMatchOverdue(insideGrace, now)).toBe(false);
    expect(isScheduledMatchOverdue(outsideGrace, now)).toBe(true);
  });

  it('keeps additional future scheduled matches in secondaryScheduled sorted ascending', () => {
    const day16 = makeMatch({ id: 'm-16', played_at: '2026-12-16T23:00:00Z' });
    const day23 = makeMatch({ id: 'm-23', played_at: '2026-12-23T23:00:00Z' });
    const day30 = makeMatch({ id: 'm-30', played_at: '2026-12-30T23:00:00Z' });

    const res = partitionScheduledMatches([day30, day16, day23], now);

    expect(res.featuredMatch?.id).toBe('m-16');
    expect(res.secondaryScheduled.map((x) => [x.match.id, x.isOverdue])).toEqual([
      ['m-23', false],
      ['m-30', false],
    ]);
    expect(res.pendingOtherCount).toBe(0);
  });

  it('falls back to most recent overdue match when no upcoming matches exist', () => {
    const day10 = makeMatch({ id: 'm-10', played_at: '2026-12-10T23:00:00Z' });
    const day15 = makeMatch({ id: 'm-15', played_at: '2026-12-15T23:00:00Z' });

    const res = partitionScheduledMatches([day10, day15], now);

    expect(res.featuredMatch?.id).toBe('m-15');
    expect(res.featuredIsOverdue).toBe(true);
    expect(res.secondaryScheduled).toEqual([{ match: day10, isOverdue: true }]);
    expect(res.pendingOtherCount).toBe(1);
  });

  it('returns empty state after deleting the only scheduled match', () => {
    const res = partitionScheduledMatches([], now);
    expect(res.featuredMatch).toBeNull();
    expect(res.featuredIsOverdue).toBe(false);
    expect(res.secondaryScheduled).toEqual([]);
    expect(res.pendingOtherCount).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/domain/match-schedule.test.ts`
Expected: FAIL (module `./match-schedule` not found).

- [ ] **Step 3: Implement `src/lib/domain/match-schedule.ts`**

Implement `OVERDUE_GRACE_MS`, `isScheduledMatchOverdue`, and `partitionScheduledMatches`:
- Filter `matches` to `status === 'scheduled'`.
- Split into `upcoming` (`!isScheduledMatchOverdue`, sorted ascending by `played_at`) and `overdue` (`isScheduledMatchOverdue`, sorted descending by `played_at`).
- `featuredMatch = upcoming[0] ?? overdue[0] ?? null`.
- `featuredIsOverdue = upcoming.length === 0 && overdue.length > 0`.
- `secondaryScheduled` lists remaining `upcoming.slice(1)` (`isOverdue: false`) followed by remaining `overdue` (`upcoming.length > 0 ? overdue : overdue.slice(1)`, `isOverdue: true`).
- `pendingOtherCount` is the count of items in `secondaryScheduled` with `isOverdue === true`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/domain/match-schedule.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/domain/match-schedule.ts src/lib/domain/match-schedule.test.ts
git commit -m "feat: add match schedule partitioning to prevent overdue games hiding upcoming ones"
```

---

### Task 2: Módulo de Domínio da Súmula (`sumula.ts`)

**Files:**
- Create: `src/lib/domain/sumula.ts`
- Test: `src/lib/domain/sumula.test.ts`

**Interfaces:**
- Consumes: `ComputedMemberProfile` from `./compute-team-state`, `MatchAttendanceRow`, `MatchPlayerStatRow`, `MatchSide`, `VotingStatus` from `@/types/database`
- Produces:
  - `export interface EditablePlayerRow { memberId: string; included: boolean; side: MatchSide; goals: number; assists: number; ownGoals: number; saves: number; cleanSheet: boolean; }`
  - `export function resolveVotingStatusAfterSumulaSave(currentStatus: VotingStatus, openVoting: boolean): VotingStatus`
  - `export function buildInitialSumulaRows(profiles: ComputedMemberProfile[], attendance: MatchAttendanceRow[], existingStats: MatchPlayerStatRow[]): Record<string, EditablePlayerRow>`
  - `export function mergeMissingMembersIntoSumulaRows(currentRows: Record<string, EditablePlayerRow>, profiles: ComputedMemberProfile[], attendance: MatchAttendanceRow[], existingStats: MatchPlayerStatRow[]): Record<string, EditablePlayerRow>`
  - `export function filterAvailableSumulaMembers(profiles: ComputedMemberProfile[], rows: Record<string, EditablePlayerRow>, query: string): ComputedMemberProfile[]`

- [ ] **Step 1: Write the failing tests in `src/lib/domain/sumula.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import {
  buildInitialSumulaRows,
  filterAvailableSumulaMembers,
  mergeMissingMembersIntoSumulaRows,
  resolveVotingStatusAfterSumulaSave,
} from './sumula';
import type { ComputedMemberProfile } from './compute-team-state';
import { DEFAULT_AVATAR_CONFIG } from '@/types/database';

function makeProfile(
  id: string,
  nickname: string,
  position: ComputedMemberProfile['member']['position'],
  displayName = nickname,
  isGuest = false
): ComputedMemberProfile {
  return {
    member: {
      id,
      teamId: 'team-1',
      userId: isGuest ? null : `u-${id}`,
      role: 'player',
      isGuest,
      isActive: true,
      displayName,
      nickname,
      position,
      avatar: DEFAULT_AVATAR_CONFIG,
      joinedAt: '2026-12-01T00:00:00Z',
      leftAt: null,
    },
    matchesPlayed: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    goals: 0,
    assists: 0,
    ownGoals: 0,
    saves: 0,
    cleanSheets: 0,
    totalXp: 0,
    level: 1,
    xpIntoLevel: 0,
    xpForNextLevel: 200,
    league: { id: 'varzea', label: 'Várzea', rarity: 'common', minXp: 0, maxXp: 499, icon: '🌱' },
    currentStreak: 0,
    bestStreak: 0,
    awards: { mvp: 0, garcom: 0, paredao: 0, bagre: 0 },
    attributes: { FIN: 50, PAS: 50, DRI: 50, DEF: 50, FIS: 50 },
    overall: 50,
    achievements: [],
  };
}

describe('sumula domain helpers', () => {
  it('preserves finished voting status when openVoting is false, and reopens when true', () => {
    expect(resolveVotingStatusAfterSumulaSave('finished', false)).toBe('finished');
    expect(resolveVotingStatusAfterSumulaSave('finished', true)).toBe('open');
    expect(resolveVotingStatusAfterSumulaSave('closed', true)).toBe('open');
    expect(resolveVotingStatusAfterSumulaSave('closed', false)).toBe('closed');
    expect(resolveVotingStatusAfterSumulaSave('open', false)).toBe('closed');
  });

  it('builds initial rows marking existing stat participants as included and others as available to add', () => {
    const p1 = makeProfile('m1', 'João', 'ATA');
    const p2 = makeProfile('m2', 'Carlos', 'MEI');
    const rows = buildInitialSumulaRows(
      [p1, p2],
      [],
      [
        {
          id: 's1',
          match_id: 'match-1',
          member_id: 'm1',
          side: 'A',
          goals: 2,
          assists: 1,
          own_goals: 0,
          saves: 0,
          clean_sheet: false,
        },
      ]
    );

    expect(rows.m1.included).toBe(true);
    expect(rows.m1.goals).toBe(2);
    expect(rows.m2.included).toBe(false);
    expect(rows.m2.goals).toBe(0);
  });

  it('merges newly appearing team members without clobbering unsaved edits on existing rows', () => {
    const p1 = makeProfile('m1', 'João', 'ATA');
    const p2 = makeProfile('m2', 'NovoMembro', 'GOL');
    const current = buildInitialSumulaRows([p1], [], []);
    current.m1.goals = 3;
    current.m1.included = true;

    const merged = mergeMissingMembersIntoSumulaRows(current, [p1, p2], [], []);

    expect(merged.m1.goals).toBe(3);
    expect(merged.m2).toBeDefined();
    expect(merged.m2.included).toBe(false);
  });

  it('filters available (not included) members case-insensitively and accent-insensitively by nickname, displayName or position', () => {
    const p1 = makeProfile('m1', 'Joãozinho', 'ATA', 'João Silva');
    const p2 = makeProfile('m2', 'Vitor', 'GOL', 'Vitor Rocha');
    const p3 = makeProfile('m3', 'André', 'LAT', 'André Lima');
    const rows = buildInitialSumulaRows([p1, p2, p3], [], [
      { id: 's1', match_id: 'match-1', member_id: 'm2', side: 'A', goals: 0, assists: 0, own_goals: 0, saves: 4, clean_sheet: true },
    ]);

    expect(filterAvailableSumulaMembers([p1, p2, p3], rows, '').map((p) => p.member.id)).toEqual(['m3', 'm1']);
    expect(filterAvailableSumulaMembers([p1, p2, p3], rows, 'joao').map((p) => p.member.id)).toEqual(['m1']);
    expect(filterAvailableSumulaMembers([p1, p2, p3], rows, 'lat').map((p) => p.member.id)).toEqual(['m3']);
    expect(filterAvailableSumulaMembers([p1, p2, p3], rows, 'silva').map((p) => p.member.id)).toEqual(['m1']);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/domain/sumula.test.ts`
Expected: FAIL (module `./sumula` not found).

- [ ] **Step 3: Implement `src/lib/domain/sumula.ts`**

Implement the 4 pure functions:
- `resolveVotingStatusAfterSumulaSave`: returns `'open'` when `openVoting` is true, preserves `'finished'` when `currentStatus === 'finished'` and `openVoting` is false, otherwise returns `'closed'`.
- `buildInitialSumulaRows`: keeps current logic for initial `included` and `side` (when `existingStats.length > 0`, `included = Boolean(st)`; otherwise `att ? att.status === 'yes' : true`; `side = st?.side ?? att?.assigned_side ?? (idx % 2 === 0 ? 'A' : 'B')`).
- `mergeMissingMembersIntoSumulaRows`: returns `currentRows` if all `profiles` already exist as keys; otherwise copies `currentRows` and adds defaults for missing `profiles` (with `included: false` when `existingStats.length > 0` or `Object.values(currentRows).some((r) => r.included)`).
- `filterAvailableSumulaMembers`: returns members where `rows[p.member.id]?.included === false`, filtered by normalized (NFD strip diacritics + lowercase) match against `nickname`, `displayName`, or `position`, sorted alphabetically by `nickname` (`localeCompare(..., 'pt-BR')`).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/domain/sumula.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/domain/sumula.ts src/lib/domain/sumula.test.ts
git commit -m "feat: add sumula domain helpers for member addition and voting status preservation"
```

---

### Task 3: Migration RLS Admin-Only + Server Actions (`deleteMatchAction` e fix em `saveSumulaAction`)

**Files:**
- Create: `supabase/migrations/0003_admin_delete_matches.sql`
- Modify: `src/app/actions/matches.ts`
- Test: `src/app/actions/matches.test.ts`

**Interfaces:**
- Consumes: `resolveVotingStatusAfterSumulaSave` from `@/lib/domain/sumula`, `createClient` from `@/lib/supabase/server`, `ActionResult` from `./auth`
- Produces:
  - `export async function deleteMatchAction(input: { teamId: string; matchId: string }): Promise<ActionResult>`
  - Updated `saveSumulaAction` preserving `voting_status: 'finished'` via `resolveVotingStatusAfterSumulaSave`

- [ ] **Step 1: Create `supabase/migrations/0003_admin_delete_matches.sql`**

Idempotent SQL migration dropping `"matches_delete_manager"` and `"matches_delete_admin"` on `public.matches`, then creating `"matches_delete_admin"` `for delete using (public.is_team_admin(team_id));`.

- [ ] **Step 2: Write the failing tests in `src/app/actions/matches.test.ts`**

Mock `@/lib/supabase/server` (`createClient`) and `next/cache` (`revalidatePath`) with `vi.mock`:
- `deleteMatchAction` rejects invalid UUIDs without touching DB.
- `deleteMatchAction` rejects unauthenticated users (`Usuário não autenticado`).
- `deleteMatchAction` rejects `captain` or `player` (`Apenas Admins podem excluir partidas`) and never calls `.delete()` on `matches`.
- `deleteMatchAction` returns `{ ok: false, error: 'Partida não encontrada ou já excluída' }` when admin deletes a match that returns `data: null` (wrong team or already deleted).
- `deleteMatchAction` succeeds for active `admin`, deletes matching `(id, team_id)`, and revalidates `/t/${teamId}`, `/t/${teamId}/jogos`, `/t/${teamId}/rankings`, `/t/${teamId}/elenco`.
- `saveSumulaAction` reads current match `voting_status` and preserves `'finished'` when `openVoting: false`, while updating to `'open'` when `openVoting: true`.

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run src/app/actions/matches.test.ts`
Expected: FAIL (`deleteMatchAction` not exported / `voting_status` overwritten).

- [ ] **Step 4: Implement `deleteMatchAction` and update `saveSumulaAction` in `src/app/actions/matches.ts`**

- Add `deleteMatchSchema = z.object({ teamId: z.string().uuid(), matchId: z.string().uuid() })`.
- In `deleteMatchAction`:
  1. Validate with `deleteMatchSchema`.
  2. `supabase.auth.getUser()` → if `!user`, return `{ ok: false, error: 'Usuário não autenticado' }`.
  3. Query `team_members` (`select('id, role').eq('team_id', teamId).eq('user_id', user.id).is('left_at', null).maybeSingle()`) → if `member?.role !== 'admin'`, return `{ ok: false, error: 'Apenas Admins podem excluir partidas' }`.
  4. Delete from `matches` with `.delete().eq('id', matchId).eq('team_id', teamId).select('id').maybeSingle()`. If `error`, return `{ ok: false, error: error.message }`. If `!deleted`, return `{ ok: false, error: 'Partida não encontrada ou já excluída' }`.
  5. Revalidate `/t/${teamId}`, `/t/${teamId}/jogos`, `/t/${teamId}/rankings`, `/t/${teamId}/elenco`.
- In `saveSumulaAction`:
  1. Fetch existing match `voting_status` (`supabase.from('matches').select('voting_status').eq('id', matchId).eq('team_id', teamId).maybeSingle()`). If error or `!existingMatch`, return `{ ok: false, error: matchErr?.message ?? 'Partida não encontrada' }`.
  2. Compute `nextVotingStatus = resolveVotingStatusAfterSumulaSave(existingMatch.voting_status, openVoting)`.
  3. Use `voting_status: nextVotingStatus` in the `matches` update.

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/app/actions/matches.test.ts`
Expected: PASS (all tests in `matches.test.ts`).

- [ ] **Step 6: Commit**

```bash
git add supabase/migrations/0003_admin_delete_matches.sql src/app/actions/matches.ts src/app/actions/matches.test.ts
git commit -m "feat: add admin-only deleteMatchAction with RLS migration and preserve finished voting on sumula save"
```

---

### Task 4: Botão de Exclusão em 2 Passos + Home, Jogos e Detalhe do Jogo

**Files:**
- Create: `src/components/match/DeleteMatchButton.tsx`
- Modify: `src/app/t/[teamId]/page.tsx`
- Modify: `src/app/t/[teamId]/jogos/page.tsx`
- Modify: `src/app/t/[teamId]/jogos/[matchId]/page.tsx`

**Interfaces:**
- Consumes: `deleteMatchAction` from `@/app/actions/matches`, `partitionScheduledMatches` from `@/lib/domain/match-schedule`
- Produces:
  - `DeleteMatchButton({ teamId, matchId, matchStatus, redirectTo, compact }: DeleteMatchButtonProps)`

- [ ] **Step 1: Create `src/components/match/DeleteMatchButton.tsx`**

Client component with local `confirming` state and `useTransition`:
- Idle state: coral outline/button `🗑️ Excluir Jogo` (or `🗑️ Excluir` when `compact`).
- Confirming state: shows concise warning (`Excluir partida?` or for `completed`: `Excluir partida concluída? Gols, XP e votos serão removidos.`) + `Sim, excluir` (`fn-btn fn-btn-coral fn-btn-sm`) and `Cancelar` (`fn-btn fn-btn-outline fn-btn-sm`).
- On confirm: calls `deleteMatchAction({ teamId, matchId })`; on error shows coral toast; on success shows sky/green toast `'🗑️ Partida excluída com sucesso!'`, navigates with `router.push(redirectTo)` if `redirectTo` is set, and calls `router.refresh()`.

- [ ] **Step 2: Update `src/app/t/[teamId]/page.tsx` (Home do Time)**

- Replace inline `upcomingMatch` sort with `const schedule = partitionScheduledMatches(ctx.matches)`.
- Use `schedule.featuredMatch` in the hero:
  - Badge shows `⚠️ JOGO PENDENTE · ...` if `schedule.featuredIsOverdue`, else `📅 PRÓXIMO JOGO · ...`.
- Below the hero (when `schedule.pendingOtherCount > 0`), render an alert card linking to `/t/${ctx.team.id}/jogos#pendentes`:
  - Title: `⚠️ {schedule.pendingOtherCount} {schedule.pendingOtherCount === 1 ? 'jogo anterior em aberto' : 'jogos anteriores em aberto'}`
  - Subtitle: `Feche a súmula ou exclua jogos antigos que não ocorreram.`
  - CTA: `Ver Pendentes →`

- [ ] **Step 3: Update `src/app/t/[teamId]/jogos/page.tsx` (Lista de Jogos)**

- Compute `const isAdmin = ctx.myMember.member.role === 'admin'`.
- Replace `scheduled`/`nextMatch` with `const schedule = partitionScheduledMatches(ctx.matches)`.
- Featured section (`schedule.featuredMatch`):
  - Title shows `⚠️ Jogo Pendente` if `schedule.featuredIsOverdue`, else `📅 Próximo Jogo`, along with date/time + `team_a_name × team_b_name` subtitle so the admin always knows which date is on screen!
  - Actions: `Abrir Súmula →` and, when `isAdmin`, `<DeleteMatchButton teamId={ctx.team.id} matchId={schedule.featuredMatch.id} matchStatus={schedule.featuredMatch.status} compact />`.
- Add section `#pendentes` when `schedule.secondaryScheduled.length > 0`:
  - Title: `📋 Outros Jogos Agendados & Pendentes ({schedule.secondaryScheduled.length})`
  - Render a 2-column grid of cards, each showing:
    - Status badge (`⚠️ PENDENTE (PASSADO)` in coral/gold if `isOverdue` else `📅 AGENDADO`), mode badge, formatted date/time and location, `team_a_name × team_b_name`.
    - Actions: `Abrir / Súmula →` link + (if `isAdmin`) `<DeleteMatchButton teamId={ctx.team.id} matchId={match.id} matchStatus={match.status} compact />`.

- [ ] **Step 4: Update `src/app/t/[teamId]/jogos/[matchId]/page.tsx` (Detalhe do Jogo)**

- Compute `const isAdmin = ctx.myMember.member.role === 'admin'`.
- In the header actions next to the status badge, render `<DeleteMatchButton teamId={ctx.team.id} matchId={match.id} matchStatus={match.status} redirectTo={`/t/${ctx.team.id}/jogos`} />` when `isAdmin`.

- [ ] **Step 5: Run tests and TypeScript/lint check**

Run: `npm test && npm run lint`
Expected: PASS with 0 errors.

- [ ] **Step 6: Commit**

```bash
git add src/components/match/DeleteMatchButton.tsx src/app/t/[teamId]/page.tsx src/app/t/[teamId]/jogos/page.tsx src/app/t/[teamId]/jogos/[matchId]/page.tsx
git commit -m "feat: add admin delete match UI and list all scheduled and pending matches"
```

---

### Task 5: Súmula Melhorada para Adicionar Membros em Jogos Já Ocorridos (`SumulaEditor.tsx`)

**Files:**
- Modify: `src/components/match/SumulaEditor.tsx`

**Interfaces:**
- Consumes: `buildInitialSumulaRows`, `filterAvailableSumulaMembers`, `mergeMissingMembersIntoSumulaRows`, `type EditablePlayerRow` from `@/lib/domain/sumula`
- Produces: Improved `SumulaEditor` UX for adding registered team members to completed/scheduled matches and editing their stats without losing finished voting results.

- [ ] **Step 1: Refactor `SumulaEditor.tsx` to use `src/lib/domain/sumula.ts` and sync new members**

- Replace inline `EditablePlayerRow` and `useState` initializer with `buildInitialSumulaRows(activeOrParticipated, attendance, existingStats)`.
- Add `useEffect` calling `setRows((prev) => mergeMissingMembersIntoSumulaRows(prev, activeOrParticipated, attendance, existingStats))` so newly registered members appear cleanly after `router.refresh()`.
- Add `memberSearch` state (`''`) and compute:
  - `participatingProfiles`: `activeOrParticipated.filter((p) => rows[p.member.id]?.included)`
  - `availableProfiles`: `filterAvailableSumulaMembers(activeOrParticipated, rows, memberSearch)`
  - `totalNotIncluded`: `activeOrParticipated.filter((p) => rows[p.member.id] && !rows[p.member.id].included).length`

- [ ] **Step 2: Split UI into "Jogadores na Súmula" and "Adicionar Membros do Time à Súmula"**

- **Jogadores na Súmula (`participatingProfiles`):**
  - Header showing count (`👥 Jogadores na Súmula ({participatingProfiles.length})`).
  - Empty hint if 0 included (`Nenhum jogador na súmula ainda. Adicione membros do time abaixo.`).
  - Each card has: Avatar, nickname, position/Avulso tag, Lado A/B toggle (when `mode === 'racha'`), `✕ Remover` button (for managers, sets `included: false`), stat summary line, and quick action buttons:
    - `+1 ⚽`, `-G` (when `goals > 0`)
    - `+1 🎯`, `-A` (when `assists > 0`)
    - `+1 🧤`, `-Def` (when `saves > 0`)
    - `+GC`, `-GC` (when `ownGoals > 0`)
    - `🧱 Clean Sheet`
- **Adicionar Membros do Time à Súmula (visible only when `isManager` and `totalNotIncluded > 0`):**
  - Dedicated dashed container with header `➕ Adicionar Membros do Time ({totalNotIncluded} disponíveis)`, short helper text (`Inclua jogadores cadastrados do elenco nesta partida para lançar gols, assistências e defesas.`), and search input (`Buscar por apelido, nome ou posição...`).
  - Grid/wrap of one-click cards/chips for each profile in `availableProfiles` showing Avatar (28px), nickname, position (and `Avulso` tag if guest), and `+ Adicionar` button (clicking sets `included: true` and keeps default side).
  - If `availableProfiles.length === 0` with a non-empty search query, show `Nenhum membro encontrado para "{memberSearch}".`.
- **Voting checkbox copy:**
  - When `match.voting_status === 'finished'`, label reads: `Reabrir votação pós-jogo (desmarcado mantém resultado já encerrado)` (default `openVoting = false`).
  - Otherwise keeps: `Abrir votação pós-jogo (MVP, Garçom, Paredão & Bagre) ao salvar`.

- [ ] **Step 3: Run full verification suite**

Run: `npm test && npm run lint && npm run build`
Expected: All Vitest tests PASS, ESLint 0 errors/warnings, Next.js production build succeeds.

- [ ] **Step 4: Commit**

```bash
git add src/components/match/SumulaEditor.tsx
git commit -m "feat: improve sumula UX to easily add team members to completed matches"
```

---

## Self-Review Notes

- **Spec coverage:**
  - 5.1 Multi-scheduled / overdue partitioning + Home banner + Jogos full list → Tasks 1 & 4.
  - 5.2 Admin-only RLS (`0003_admin_delete_matches.sql`), `deleteMatchAction`, 2-step `DeleteMatchButton` on Jogos & MatchDetailPage → Tasks 3 & 4.
  - 5.3 Post-match member addition UI, `-Def`/`-GC`, state sync, `voting_status: 'finished'` preservation → Tasks 2, 3 & 5.
  - 6 Verification tests (`match-schedule.test.ts`, `sumula.test.ts`, `matches.test.ts`) + lint/build → Tasks 1, 2, 3 & 5.
- **Type consistency:** `EditablePlayerRow`, `ScheduledMatchPartition`, `partitionScheduledMatches`, `resolveVotingStatusAfterSumulaSave`, `deleteMatchAction` match identically across all tasks.
