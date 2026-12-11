# FutNaldos App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir a aplicação web & mobile (PWA) completa do **FutNaldos** em Next.js App Router + TypeScript + Tailwind CSS + Supabase (Auth + PostgreSQL com RLS), fiel ao Design System `futnaldos-design-system.html` e com motor de gamificação determinístico coberto por testes TDD.

**Architecture:** Next.js App Router com `@supabase/ssr` para sessão segura via cookies HTTP-only e middleware, schema PostgreSQL com RLS estrito e RPCs `SECURITY DEFINER` para convite/criação/votos anônimos agregados, e camada de domínio pura em `src/lib/domain/` que recalcula XP, níveis, ligas, OVR/atributos da cartinha, streak, 6 conquistas, 5 rankings, H2H e sorteio balanceado.

**Tech Stack:** Next.js (App Router), React 19, TypeScript (strict), Tailwind CSS v4, `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `lucide-react`, `vitest`.

**Spec:** `docs/superpowers/specs/2026-12-10-futnaldos-app-design.md`

---

## Global Constraints

- Preservar o arquivo existente `futnaldos-design-system.html` intacto na raiz.
- Identidade visual fiel ao Design System FutNaldos: fontes `Fredoka` + `Nunito` + `JetBrains Mono`, botões 3D táteis, tema Light-first (**Dia de Jogo**) + Dark (**Estádio Noturno**) persistido em `localStorage`.
- Tom de voz em português brasileiro (resenha de pelada: *"Bora pro racha!"*, *"Bagre da Rodada"*, *"Apita o juiz!"*).
- Toda proteção de permissão (`admin`/`captain`/`player`, voto anônimo, elegibilidade de candidatos, `left_at`) aplicada tanto em RLS/RPC no PostgreSQL quanto na UI.
- Se `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` não estiverem configuradas, exibir tela amigável de setup em vez de crash.
- Todo módulo de domínio em `src/lib/domain/` construído com TDD (teste falhando primeiro → implementação mínima → verde).

## Review Focus

1. **Partidas com 0 jogos / novo jogador sem histórico:** OVR deve começar em `65` (atributos base `65`), nível `1`, liga `Várzea`, `streak = 0`, sem divisão por zero (`NaN`) em médias ou Aproveitamento. (Testado na Task 3)
2. **Gol contra maior que gols/XP negativo na partida:** XP de uma partida nunca pode ficar abaixo de `0` mesmo com múltiplos gols contra. (Testado na Task 3)
3. **Empate na votação pós-jogo e voto em jogo ainda aberto (`voting_status = 'open'`):** Prêmios e XP de votação só contam quando `voting_status = 'finished'`; em empate no 1º lugar, todos empatados recebem o prêmio/XP. (Testado na Task 3)
4. **Convidados (`is_guest = true`) e membros inativos (`left_at != null`) nos Rankings/H2H:** Por padrão ficam fora de Rankings/Pódio/H2H; com `includeGuests = true`, avulsos ativos entram nos Rankings; ex-membros continuam preservando resultados de jogos antigos sem entrar no ranking ativo; Aproveitamento exige `>= 3` jogos. (Testado na Task 4)
5. **Sorteio balanceado com número ímpar de jogadores e 2+ goleiros:** Goleiros (`GOL`) são separados em lados opostos primeiro e a diferença de tamanho entre Time A e Time B nunca ultrapassa `1`. (Testado na Task 5)

---

## File Structure Map

- `package.json`, `next.config.ts`, `tsconfig.json`, `vitest.config.ts`, `.env.example`, `.gitignore`
- `supabase/migrations/0001_initial_schema.sql` — Enums, tabelas, constraints, índices, helpers RLS, políticas RLS, RPCs e trigger `handle_new_user`.
- `supabase/seed.sql` — Script opcional de dados de exemplo para testar rápido após configurar o Supabase.
- `src/types/database.ts` — Tipos TypeScript alinhados 1:1 com o schema PostgreSQL e domínio.
- `src/lib/supabase/env.ts` — Validação segura das variáveis de ambiente Supabase (`isSupabaseConfigured()`).
- `src/lib/supabase/client.ts` — Browser client (`createBrowserClient`).
- `src/lib/supabase/server.ts` — Server Component / Server Action client (`createServerClient`).
- `src/lib/supabase/middleware.ts` + `src/middleware.ts` — Refresh de sessão e redirecionamento de rotas protegidas preservando `?next=`.
- `src/lib/domain/xp.ts` + `src/lib/domain/xp.test.ts` — Cálculo de XP por partida, streak, nível, liga/raridade e prêmios de votação.
- `src/lib/domain/player-card.ts` + `src/lib/domain/player-card.test.ts` — Atributos (`FIN/PAS/DRI/DEF/FIS`), OVR por posição e 6 conquistas.
- `src/lib/domain/rankings.ts` + `src/lib/domain/rankings.test.ts` — 5 abas de Ranking (filtro avulsos + mín. 3 jogos no Aproveitamento) e cálculo Head-to-Head (H2H).
- `src/lib/domain/team-draw.ts` + `src/lib/domain/team-draw.test.ts` — Algoritmo de sorteio balanceado por OVR separando goleiros + cálculo de placar automático da súmula.
- `src/lib/domain/compute-team-state.ts` — Orquestrador que recebe os dados crus do time do Supabase e devolve todos os cards, rankings, conquistas e stats prontos para as páginas.
- `src/lib/data/team-queries.ts` — Queries server-side reutilizáveis para carregar dados do time, partidas, votos agregados e perfil.
- `src/app/globals.css`, `src/app/layout.tsx`, `src/app/manifest.ts` — Design tokens Light/Dark, fontes Google, ThemeProvider + ToastProvider.
- `src/components/ui/` — `ThemeProvider.tsx`, `ToastProvider.tsx`, `ArcadeButton.tsx`, `AvatarSVG.tsx`, `CrestSVG.tsx`, `SetupRequiredScreen.tsx`.
- `src/components/layout/AppShell.tsx` — Shell responsivo (Web Sidebar + Mobile Header + Bottom Tab Bar + FAB `+`).
- `src/components/gamification/` — `PlayerCard.tsx`, `XpBar.tsx`, `DivisionLadder.tsx`, `StreakCard.tsx`, `AchievementsGrid.tsx`, `H2HCompare.tsx`, `VotingPanel.tsx`.
- `src/components/match/` — `MatchCard.tsx`, `AttendancePresenceWidget.tsx`, `BalancedDrawWidget.tsx`, `SumulaEditor.tsx`, `RankingsView.tsx`.
- `src/app/actions/` — `auth.ts`, `profile.ts`, `teams.ts`, `matches.ts`, `votes.ts` (Server Actions validadas com `zod`).
- Pages:
  - `src/app/page.tsx`
  - `src/app/login/page.tsx`
  - `src/app/cadastro/page.tsx`
  - `src/app/auth/callback/route.ts`
  - `src/app/onboarding/page.tsx`
  - `src/app/j/[code]/page.tsx`
  - `src/app/times/page.tsx`
  - `src/app/perfil/page.tsx`
  - `src/app/t/[teamId]/layout.tsx`
  - `src/app/t/[teamId]/page.tsx`
  - `src/app/t/[teamId]/rankings/page.tsx`
  - `src/app/t/[teamId]/elenco/page.tsx`
  - `src/app/t/[teamId]/jogos/page.tsx`
  - `src/app/t/[teamId]/jogos/novo/page.tsx`
  - `src/app/t/[teamId]/jogos/[matchId]/page.tsx`
- `README.md` — Guia de configuração rápida do Supabase, execução local, testes e deploy na Vercel.

---

## Tasks

### Task 1: Project Scaffold, Tooling & Design System Tokens
**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `postcss.config.mjs`, `vitest.config.ts`, `.env.example`, `.gitignore`, `src/app/globals.css`, `src/app/manifest.ts`, `src/types/database.ts`

- [ ] **Step 1:** Inicializar repositório git (se ainda não inicializado) e criar estrutura Next.js App Router + TypeScript + Tailwind CSS v4 + Vitest + Supabase + Zod + Lucide icons.
- [ ] **Step 2:** Portar todos os tokens CSS (`:root` Light + `[data-theme="dark"]`, botões 3D táteis, cards, cartinhas, raridades, animações spring) de `futnaldos-design-system.html` para `src/app/globals.css`.
- [ ] **Step 3:** Criar `src/types/database.ts` com todos os tipos compartilhados do banco e domínio.
- [ ] **Step 4:** Verificar `npx tsc --noEmit` e `npm test -- --run` (smoke).
- [ ] **Step 5:** Commit inicial da base do projeto.

### Task 2: Supabase PostgreSQL Schema, RLS Policies, RPCs & SSR Client Layer
**Files:**
- Create: `supabase/migrations/0001_initial_schema.sql`, `supabase/seed.sql`, `src/lib/supabase/env.ts`, `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/middleware.ts`, `src/middleware.ts`

- [ ] **Step 1:** Escrever `supabase/migrations/0001_initial_schema.sql` implementando 100% da Seção 5 do spec (enums, 7 tabelas com `left_at`, constraints, trigger `handle_new_user`, helpers RLS, 5 RPCs `SECURITY DEFINER`, políticas RLS completas incluindo anonimato em `match_votes` e elegibilidade de candidatos).
- [ ] **Step 2:** Escrever `supabase/seed.sql` (instruções + seed opcional seguro).
- [ ] **Step 3:** Implementar `src/lib/supabase/env.ts`, `client.ts`, `server.ts`, `middleware.ts` e `src/middleware.ts` com fallback gracioso quando env vars não estiverem definidas.
- [ ] **Step 4:** Verificar `npx tsc --noEmit` e commit.

### Task 3: Gamification Engine — XP, Streak, Voting Winners, Player Card & Achievements (TDD)
**Files:**
- Create: `src/lib/domain/xp.ts`, `src/lib/domain/xp.test.ts`, `src/lib/domain/player-card.ts`, `src/lib/domain/player-card.test.ts`

- [ ] **Step 1:** Escrever testes que falham em `src/lib/domain/xp.test.ts` cobrindo: jogador sem jogos, XP base/vitória/empate/gols/assists/gol contra (floor 0), defesas + clean sheet, bônus 1.2x com streak >= 3, prêmios apenas em `voting_status === 'finished'` com empates no 1º lugar, níveis (`200 XP/nível`) e todas as 5 ligas/raridades.
- [ ] **Step 2:** Rodar `npx vitest run src/lib/domain/xp.test.ts` e confirmar falha (RED).
- [ ] **Step 3:** Implementar `src/lib/domain/xp.ts` (mínimo limpo para passar) e rodar testes (GREEN).
- [ ] **Step 4:** Escrever testes que falham em `src/lib/domain/player-card.test.ts` cobrindo: OVR base `65` sem jogos, cálculo ponderado por posição (`ATA/MEI/ZAG/GOL/CORINGA`), clamp `60–99`, e todas as 6 conquistas (`hat_trick`, `invicto_5`, `rei_assistencia`, `fominha`, `craque_3x`, `muralha`).
- [ ] **Step 5:** Confirmar RED, implementar `src/lib/domain/player-card.ts`, confirmar GREEN e commitar.

### Task 4: Rankings (5 Tabs) & Head-to-Head Rivalry Engine (TDD)
**Files:**
- Create: `src/lib/domain/rankings.ts`, `src/lib/domain/rankings.test.ts`

- [ ] **Step 1:** Escrever testes que falham em `src/lib/domain/rankings.test.ts` cobrindo: 5 abas (`artilheiros`, `garcons`, `mvp`, `aproveitamento` com mínimo 3 jogos, `paredao`), exclusão padrão de `is_guest` e `left_at != null`, toggle `includeGuests = true`, e H2H em jogos `racha` (vitórias, empates, gols no confronto, tag *"Freguês oficial"* com diff >= 3).
- [ ] **Step 2:** Confirmar RED, implementar `src/lib/domain/rankings.ts`, confirmar GREEN e commitar.

### Task 5: Balanced Team Draw, Súmula Score Calculator & Team State Orchestrator (TDD)
**Files:**
- Create: `src/lib/domain/team-draw.ts`, `src/lib/domain/team-draw.test.ts`, `src/lib/domain/compute-team-state.ts`

- [ ] **Step 1:** Escrever testes que falham em `src/lib/domain/team-draw.test.ts` cobrindo: separação de goleiros (`GOL`), equilíbrio de soma de OVR, tamanho com diferença máxima de 1 em listas ímpares, e cálculo automático de placar para `racha` (com gol contra somando pro adversário) e `adversario`.
- [ ] **Step 2:** Confirmar RED, implementar `src/lib/domain/team-draw.ts` e `src/lib/domain/compute-team-state.ts`, rodar toda a suíte `npm test` (GREEN) e commitar.

### Task 6: Shared UI Kit, SVG Factories, App Shell, Auth, Onboarding, Invite & Teams Hub
**Files:**
- Create: `src/components/ui/*`, `src/components/layout/AppShell.tsx`, `src/app/layout.tsx`, `src/app/actions/auth.ts`, `src/app/actions/profile.ts`, `src/app/actions/teams.ts`, `src/app/page.tsx`, `src/app/login/page.tsx`, `src/app/cadastro/page.tsx`, `src/app/auth/callback/route.ts`, `src/app/onboarding/page.tsx`, `src/app/j/[code]/page.tsx`, `src/app/times/page.tsx`, `src/app/perfil/page.tsx`

- [ ] **Step 1:** Implementar UI kit Arcade (`ThemeProvider`, `ToastProvider`, `AvatarSVG`, `CrestSVG`, `SetupRequiredScreen`) + `AppShell` responsivo (Web Sidebar + Mobile Bottom Bar + FAB `+`).
- [ ] **Step 2:** Implementar Server Actions de Auth, Profile e Teams (`createTeam`, `joinTeamByCode`, `updateMemberRole`, `addGuestMember`, `leaveOrRemoveMember`, `updateTeamSettings`).
- [ ] **Step 3:** Implementar páginas `/login`, `/cadastro`, `/auth/callback`, `/onboarding` (com editor interativo de Avatar SVG), `/j/[code]` (convite público com preview), `/times` e `/perfil`.
- [ ] **Step 4:** Verificar `npx tsc --noEmit` e commitar.

### Task 7: Core Team Experience — Home, Rankings/Pódio, Elenco/Cartinhas/H2H, Jogos/Presença/Sorteio & Súmula/Votação
**Files:**
- Create: `src/lib/data/team-queries.ts`, `src/app/actions/matches.ts`, `src/app/actions/votes.ts`, `src/components/gamification/*`, `src/components/match/*`, `src/app/t/[teamId]/layout.tsx`, `src/app/t/[teamId]/page.tsx`, `src/app/t/[teamId]/rankings/page.tsx`, `src/app/t/[teamId]/elenco/page.tsx`, `src/app/t/[teamId]/jogos/page.tsx`, `src/app/t/[teamId]/jogos/novo/page.tsx`, `src/app/t/[teamId]/jogos/[matchId]/page.tsx`, `README.md`

- [ ] **Step 1:** Implementar queries server-side (`src/lib/data/team-queries.ts`) e Server Actions de Partidas/Presença/Sorteio/Súmula (`matches.ts`) e Votação Pós-Jogo (`votes.ts`).
- [ ] **Step 2:** Implementar componentes de Gamificação (`PlayerCard`, `XpBar`, `DivisionLadder`, `StreakCard`, `AchievementsGrid`, `H2HCompare`, `VotingPanel`) e Domínio (`MatchCard`, `AttendancePresenceWidget`, `BalancedDrawWidget`, `SumulaEditor`, `RankingsView`).
- [ ] **Step 3:** Implementar todas as rotas sob `/t/[teamId]/*` (Layout com shell + switcher de times, Home, Rankings, Elenco, Jogos, Novo Jogo, Detalhe da Partida com Súmula + Votação) e `README.md`.
- [ ] **Step 4:** Commitar.

### Task 8: End-to-End Verification & Final Polish
- [ ] **Step 1:** Rodar suíte completa de testes (`npm test`).
- [ ] **Step 2:** Rodar checagem estrita TypeScript (`npx tsc --noEmit`).
- [ ] **Step 3:** Rodar ESLint (`npm run lint`).
- [ ] **Step 4:** Rodar build de produção completo (`npm run build`).
- [ ] **Step 5:** Smoke test do servidor Next.js em modo local verificando HTTP 200 na rota principal (com tela amigável de setup Supabase quando sem `.env.local`) e conferir `git status` / `git log`.
