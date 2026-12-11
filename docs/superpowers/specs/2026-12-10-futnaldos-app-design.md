# FutNaldos — Application Design Document

**Date:** 2026-12-10  
**Status:** Approved — Autonomous Execution Authorized (sem necessidade de aprovações intermediárias; todas as decisões técnicas anotadas ao final)  
**Design System Reference:** `futnaldos-design-system.html`

---

## 1. Intent & Why

**FutNaldos** é um aplicativo web e mobile (PWA) para grupos de futebol semanal ("peladas/rachas") que transforma o registro de presença, placares, gols e assistências em uma experiência gamificada vibrante (inspiração Duolingo / Brawl Stars).

O objetivo não é fazer uma planilha fria de estatísticas: cada jogo semanal gera conversa, zoeira saudável ("Bagre da Rodada"), evolução visível de cartinhas de jogador, streaks de presença e rankings disputados entre amigos — tudo acessível na beira do campo pelo celular ou em casa pelo desktop.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Autenticação via **Supabase Auth** (Email/Senha + Google OAuth) e criação de perfil com apelido, posição preferida e **avatar SVG customizável**.
- Suporte a **múltiplos times/peladas por usuário**, com criação de time (nome, escudo SVG, dia/horário, toggle de modo resenha/Bagre), papéis (`admin`, `captain`, `player`), convite via link/código estilo WhatsApp (`/j/[code]`) e suporte a **Jogadores Avulsos** (convidados sem conta).
- **Modelo de Partida Híbrida**: cada jogo pode ser registrado como **Racha Interno** (*Time Coletes vs Sem Colete*) ou **Contra Adversário** (*Meu Time vs Adversário externo*).
- Fluxo completo de pré e pós-jogo:
  - **Lista de Presença** (`Vou / Dúvida / Não vou`) + **Sorteio Balanceado por OVR** (separando goleiros automaticamente).
  - **Súmula Rápida** (placar automático por gols/gols contra + assistências + defesas/clean sheet para goleiros), operada por `admin` ou `captain`.
  - **Votação Pós-Jogo** (*Craque/MVP*, *Garçom*, *Paredão* e *Bagre/Bola Murcha*).
- **Motor de Gamificação Completo**: Cartinha Evolutiva (4 raridades + OVR + 5 atributos), XP/Níveis/Ligas, Streak de presença, 6 Conquistas/Medalhas, 5 Rankings com Pódio Top 3 e comparativo de **Rivalidade Head-to-Head (H2H)**.
- Fidelidade total ao Design System **FutNaldos** (`futnaldos-design-system.html`): estética Arcade Gamificado Vibrante, botões 3D táteis, tema Light-first (**Dia de Jogo**) + Dark (**Estádio Noturno**).
- Código limpo, testado com **Vitest** na camada de domínio e pronto para deploy na **Vercel + Supabase** (incluindo migrations SQL com RLS e `.env.example`).

### Non-Goals (Fora do escopo v1)
- Pagamentos, rachadinha financeira ou mensalidade da quadra.
- Chat em tempo real ou feed social complexo com fotos/vídeos (a resenha continua no WhatsApp com links/resumos fáceis de copiar).
- Campeonatos multi-times (tabelas de pontos corridos entre vários times cadastrados na plataforma).
- App nativo separado em React Native/Expo (coberto via PWA responsivo).

### Anti-Goals (O que seria um fracasso)
- Súmula lenta ou burocrática que demora mais de 1 minuto para preencher no celular pós-jogo.
- Regras de permissão confiando só no frontend (toda proteção precisa existir também em **Supabase RLS**).
- Inconsistência de stats/XP quando um admin corrige um gol na súmula depois de salva.

---

## 3. Architectural Approaches Considered

| Abordagem | Resumo | Trade-offs | Decisão |
| :--- | :--- | :--- | :--- |
| **A. Next.js App Router + Supabase SSR + Domínio Puro TS** | Next.js App Router com `@supabase/ssr` (cookies HTTP-only + middleware), regras de gamificação em funções puras TypeScript (`src/lib/domain/`) testadas com Vitest, e Postgres com RLS + RPCs pontuais para convite/criação. | Requer configurar `.env.local` + rodar 1 migration SQL no Supabase para uso real; zero duplicação de lógica e altíssima testabilidade/segurança. | **Escolhida** |
| **B. Database-First (PL/pgSQL Triggers)** | Cliente fino falando com Supabase e toda gamificação em triggers/views SQL. | Consistência atômica para múltiplos clientes nativos, mas difícil de testar/evoluir sem Docker/Supabase CLI local. | Descartada |
| **C. Igual à A + Modo Demo Offline (`localStorage`)** | Camada dupla de repositório alternando entre Supabase real e mock local. | Permite clicar sem conta Supabase, mas duplica persistência e pode esconder bugs de RLS. | Descartada |

---

## 4. Tech Stack & Constraints

- **Framework:** Next.js (App Router, TypeScript strict) — versão estável atual via `create-next-app`.
- **Estilização:** Tailwind CSS v4 + CSS custom properties do Design System **FutNaldos** (`--fn-green-500`, `--fn-gold-500`, `--fn-sky-500`, `--fn-purple-500`, `--fn-coral-500`, `--fn-orange-500`, superfícies Light/Dark e classes utilitárias 3D táteis).
- **Fontes:** `Fredoka`, `Nunito`, `JetBrains Mono` via `next/font/google`.
- **Backend / Auth / DB:** Supabase (`@supabase/supabase-js` + `@supabase/ssr`).
- **Validação de entrada:** `zod` para Server Actions e formulários.
- **PWA:** `src/app/manifest.ts` + ícones SVG/PNG e metatags mobile (`theme-color`, `apple-mobile-web-app-capable`).
- **Testes:** `vitest` para toda a camada de domínio (`src/lib/domain/`) e validação de regras de negócio.
- **Ambiente:** Node `v22.18`, npm `11.5`, Windows. Sem projeto Supabase conectado ainda — o projeto entrega migrations SQL prontas em `supabase/migrations/`, seed opcional em `supabase/seed.sql`, `.env.example` e guia claro em `README.md`.

---

## 5. Database Schema & Supabase Security (RLS)

Arquivo principal: `supabase/migrations/0001_initial_schema.sql`.

### 5.1 Enums
- `player_position`: `'GOL' | 'ZAG' | 'MEI' | 'ATA' | 'CORINGA'`
- `team_role`: `'admin' | 'captain' | 'player'`
- `match_mode`: `'racha' | 'adversario'`
- `match_status`: `'scheduled' | 'completed'`
- `voting_status`: `'closed' | 'open' | 'finished'`
- `attendance_status`: `'yes' | 'maybe' | 'no'`
- `match_side`: `'A' | 'B'`
- `vote_category`: `'mvp' | 'garcom' | 'paredao' | 'bagre'`

### 5.2 Tables

1. **`profiles`** (1:1 com `auth.users`)
   - `id uuid primary key references auth.users(id) on delete cascade`
   - `display_name text not null`
   - `nickname text not null`
   - `position player_position not null default 'MEI'`
   - `avatar_config jsonb not null default '{"bg":"#1CB0F6","skin":"#F2C19B","hair":"#1E293B","shirt":"#58CC02","accessory":"none"}'`
   - `onboarding_completed boolean not null default false`
   - `created_at timestamptz default now()`, `updated_at timestamptz default now()`
   - Trigger `handle_new_user()` em `auth.users` cria automaticamente o registro inicial em `profiles` usando metadata do Google ou prefixo do email.

2. **`teams`**
   - `id uuid primary key default gen_random_uuid()`
   - `name text not null`
   - `crest_config jsonb not null default '{"primary":"#58CC02","accent":"#FFC800","icon":"⚽"}'`
   - `schedule_label text not null default 'Toda Quarta · 20:00'`
   - `invite_code text unique not null` (formato `FUT-XXXX`, 4 chars alfanuméricos sem ambíguos)
   - `bagre_voting_enabled boolean not null default true`
   - `created_by uuid not null references profiles(id)`
   - `created_at timestamptz default now()`

3. **`team_members`** (suporta membros autenticados E jogadores avulsos sem conta!)
   - `id uuid primary key default gen_random_uuid()`
   - `team_id uuid not null references teams(id) on delete cascade`
   - `user_id uuid references profiles(id) on delete set null`
   - `role team_role not null default 'player'`
   - `is_guest boolean not null default false`
   - `guest_name text`
   - `guest_position player_position default 'CORINGA'`
   - `guest_avatar_config jsonb`
   - `joined_at timestamptz default now()`
   - `left_at timestamptz` *(desativação suave — preserva 100% do histórico de placares, súmulas e votos se alguém sair ou for removido; `null` = membro ativo)*
   - Constraint: `(is_guest = false AND user_id IS NOT NULL) OR (is_guest = true AND user_id IS NULL AND guest_name IS NOT NULL)`
   - Partial Unique Index: `unique (team_id, user_id) where user_id is not null`

4. **`matches`**
   - `id uuid primary key default gen_random_uuid()`
   - `team_id uuid not null references teams(id) on delete cascade`
   - `mode match_mode not null default 'racha'`
   - `status match_status not null default 'scheduled'`
   - `played_at timestamptz not null`
   - `location text not null default ''`
   - `team_a_name text not null default 'Time Coletes'`
   - `team_b_name text not null default 'Sem Colete'`
   - `score_a int not null default 0 check (score_a >= 0)`
   - `score_b int not null default 0 check (score_b >= 0)`
   - `voting_status voting_status not null default 'closed'`
   - `created_by uuid not null references profiles(id)`
   - `created_at timestamptz default now()`
   - Constraint: `voting_status = 'closed' OR status = 'completed'` *(votação só pode abrir/encerrar em jogos concluídos com súmula)*

5. **`match_attendance`**
   - `match_id uuid not null references matches(id) on delete cascade`
   - `member_id uuid not null references team_members(id) on delete restrict`
   - `status attendance_status not null default 'yes'`
   - `assigned_side match_side` (preenchido pelo Sorteio Balanceado)
   - `updated_at timestamptz default now()`
   - `primary key (match_id, member_id)`

6. **`match_player_stats`** (registro da súmula por jogador na partida)
   - `id uuid primary key default gen_random_uuid()`
   - `match_id uuid not null references matches(id) on delete cascade`
   - `member_id uuid not null references team_members(id) on delete restrict`
   - `side match_side not null default 'A'` (em `adversario`, todos os membros do grupo jogam no lado `'A'`)
   - `goals int not null default 0 check (goals >= 0)`
   - `assists int not null default 0 check (assists >= 0)`
   - `own_goals int not null default 0 check (own_goals >= 0)`
   - `saves int not null default 0 check (saves >= 0)`
   - `clean_sheet boolean not null default false`
   - `unique (match_id, member_id)`

7. **`match_votes`**
   - `id uuid primary key default gen_random_uuid()`
   - `match_id uuid not null references matches(id) on delete cascade`
   - `voter_user_id uuid not null references profiles(id) on delete cascade`
   - `category vote_category not null`
   - `nominee_member_id uuid not null references team_members(id) on delete restrict`
   - `created_at timestamptz default now()`
   - `unique (match_id, voter_user_id, category)`

### 5.3 Funções SQL & Políticas RLS
- Helpers `SECURITY DEFINER` *(todos exigem `left_at IS NULL` — apenas membros ativos)*:
  - `is_team_member(p_team_id uuid)`
  - `is_team_manager(p_team_id uuid)` (`role in ('admin', 'captain')`)
  - `is_team_admin(p_team_id uuid)` (`role = 'admin'`)
- RPCs `SECURITY DEFINER`:
  - `create_team_with_admin(p_name text, p_schedule_label text, p_crest_config jsonb, p_bagre_enabled boolean)` → gera código `FUT-XXXX` único, cria `teams` + insere criador em `team_members` como `'admin'`, retorna o time criado.
  - `get_team_preview_by_code(p_code text)` → retorna somente `{ id, name, crest_config, schedule_label, member_count }` (contando apenas `left_at IS NULL` e `is_guest = false`) para exibição segura em `/j/[code]`.
  - `join_team_by_code(p_code text)` → valida usuário autenticado, busca time por `upper(p_code)`, faz upsert em `team_members` como `'player'` (se já existia com `left_at IS NOT NULL`, reativa definindo `left_at = null` preservando todo o histórico!), retorna `team_id`.
  - `leave_or_remove_member(p_team_id uuid, p_member_id uuid)` → permite ao próprio membro sair ou ao `admin` remover alguém definindo `left_at = now()` (bloqueia se for o único `admin` ativo do time).
  - `get_team_vote_tallies(p_team_id uuid)` → valida `is_team_member(p_team_id)` e retorna **apenas contagens agregadas anônimas** `(match_id, category, nominee_member_id, vote_count)` — nunca expõe `voter_user_id`! Alimenta tanto a parcial ao vivo quanto o motor de gamificação.
- **Regras RLS:**
  - `profiles`: `SELECT` para próprio usuário ou quem compartilha algum time; `UPDATE` apenas pelo próprio usuário.
  - `teams`: `SELECT` para membros ativos; `UPDATE/DELETE` apenas `is_team_admin`.
  - `team_members`: `SELECT` para membros ativos do time (inclui inativos para renderizar nomes em partidas históricas); `INSERT` de guests (`is_guest = true`) por `is_team_manager`; `UPDATE` de `role` apenas por `is_team_admin`; sem `DELETE` direto (saída/remoção via `leave_or_remove_member` com `left_at`).
  - `matches` e `match_player_stats`: `SELECT` para membros ativos; `INSERT/UPDATE/DELETE` apenas por `is_team_manager`.
  - `match_attendance`: `SELECT` para membros ativos; qualquer membro ativo pode fazer upsert do seu próprio `status`; `is_team_manager` pode atualizar `assigned_side` (sorteio) e presença de guests.
  - `match_votes`:
    - `SELECT`: **apenas o próprio voto do usuário** (`voter_user_id = auth.uid()`), garantindo anonimato real no nível do banco! Parciais e resultados vêm exclusivamente de `get_team_vote_tallies(team_id)`.
    - `INSERT` / `UPDATE`: qualquer membro autenticado ativo do time (`is_team_member(team_id)`) pode votar/atualizar seu voto quando:
      1. `matches.status = 'completed'` e `matches.voting_status = 'open'`;
      2. `nominee_member_id` participou daquela partida (existe linha em `match_player_stats` para `(match_id, nominee_member_id)`);
      3. Se `category = 'bagre'`, `teams.bagre_voting_enabled = true`;
      4. Nas categorias positivas (`mvp`, `garcom`, `paredao`), o votante não pode votar em si mesmo (`nominee.user_id IS DISTINCT FROM auth.uid()`). No `bagre`, autovoto é permitido.

---

## 6. Gamification & Domain Engine (`src/lib/domain/`)

> **Decisão arquitetural (nossa chamada):** Em vez de armazenar XP/OVR/Conquistas como colunas mutáveis suscetíveis a erro quando um admin corrige uma súmula, todo o estado gamificado do jogador dentro de um time é **calculado de forma determinística** em `src/lib/domain/` a partir de `matches`, `match_player_stats` e `match_votes`. Para um grupo semanal (dezenas a poucas centenas de jogos/ano), esse cálculo em memória leva < 2ms e garante consistência 100% matemática em toda edição.

### 6.1 Regras de XP, Níveis & Ligas
Por partida `status = 'completed'` em que o membro tem registro em `match_player_stats`:
- Presença: `+40 XP`
- Resultado do lado do jogador: Vitória `+40 XP` | Empate `+15 XP` | Derrota `+0 XP`
- Gols: `+50 XP` por gol
- Assistências: `+35 XP` por assistência
- Gol contra: `-15 XP` por gol contra (total da partida nunca fica negativo)
- Goleiro / Paredão: `+5 XP` por defesa (máx. `+40 XP`/jogo) + `+30 XP` se `clean_sheet = true`
- Prêmios ganhos quando `voting_status = 'finished'` (vencedor = maior contagem de votos na categoria; em empate, ambos levam):
  - `mvp`: `+100 XP`
  - `garcom`: `+60 XP`
  - `paredao`: `+60 XP`
  - `bagre`: `+10 XP` *(bônus esportiva)*
- **Bônus de Streak:** quando o jogador está em sequência ≥ 3 jogos seguidos do time, a partida ganha multiplicador `1.2x` (arredondado).

**Níveis & Ligas:**
- Cada nível equivale a **200 XP** (`level = Math.floor(totalXp / 200) + 1`, progresso = `totalXp % 200` de `200`).
- **Ligas & Raridade da Cartinha:**
  - `0 – 499 XP` → **Várzea** (`common`)
  - `500 – 1.499 XP` → **Série C** (`rare`)
  - `1.500 – 2.999 XP` → **Série B** (`rare`)
  - `3.000 – 5.999 XP` → **Série A** (`epic`)
  - `6.000+ XP` → **Lenda** (`legend`)

### 6.2 Overall & Atributos da Cartinha (`FIN`, `PAS`, `DRI`, `DEF`, `FIS`)
- Jogador sem jogos começa com atributos base equilibrados (`65`) e `OVR = 65`.
- Com jogos concluídos (`n`):
  - `FIN` (Finalização): escala de `60` a `99` baseada em média de gols/jogo (`60 + min(39, goalsPerGame * 22)`).
  - `PAS` (Passe): escala de `60` a `99` baseada em média de assistências/jogo (`60 + min(39, assistsPerGame * 26)`).
  - `DRI` (Drible/Impacto): escala de `60` a `99` baseada em participações em gol por jogo + taxa de prêmios MVP.
  - `DEF` (Defesa): escala de `55` a `99` baseada em defesas/jogo, clean sheets e taxa de vitória (bônus para `GOL` e `ZAG`).
  - `FIS` (Físico/Constância): escala de `60` a `99` baseada em jogos disputados + streak atual.
- `OVR` = média ponderada por posição (`ATA`, `MEI`, `ZAG`, `GOL`, `CORINGA`), arredondada e limitada entre `60` e `99`.

### 6.3 Streak, Conquistas, Rankings, H2H & Sorteio
- **Streak:** quantidade de jogos concluídos consecutivos do time (do mais recente para trás) em que o jogador participou.
- **6 Medalhas / Conquistas:**
  1. `hat_trick` (🎩 Hat-Trick): ≥ 3 gols em um único jogo (mostra quantas vezes).
  2. `invicto_5` (🛡️ Invicto 5 Jogos): maior sequência ≥ 5 jogos seguidos sem derrota.
  3. `rei_assistencia` (🎯 Rei da Assistência): ≥ 10 assistências totais no time.
  4. `fominha` (🔥 Fominha de Presença): maior streak ≥ 6 jogos seguidos.
  5. `craque_3x` (👑 Craque Nato): ≥ 3 títulos de MVP em votações finalizadas.
  6. `muralha` (🧱 Muralha): ≥ 3 jogos com `clean_sheet = true` ou ≥ 8 defesas em um jogo.
- **5 Abas de Ranking (com Pódio Top 3):**
  - *Filtro padrão:* considera apenas membros **ativos** (`left_at IS NULL`) e **não-avulsos** (`is_guest = false`). A tela de Rankings oferece um toggle opcional **"Incluir avulsos"** (`includeGuests: boolean`) que re-executa o cálculo incluindo `is_guest = true`.
  1. **Artilheiros** (total de gols; desempate: menor nº de jogos, depois assistências)
  2. **Garçons** (total de assistências; desempate: gols)
  3. **MVP Geral** (total de XP acumulado no time)
  4. **Aproveitamento** (`(vitórias * 3 + empates) / (jogos * 3) * 100`, exige **mínimo de 3 jogos disputados** para qualificar)
  5. **Paredão** (total de defesas + `clean_sheet * 5`)
- **Rivalidade Head-to-Head (H2H):**
  - Por padrão compara membros ativos não-avulsos (`left_at IS NULL AND is_guest = false`).
  - Considera apenas partidas concluídas com `mode = 'racha'` onde os dois membros selecionados jogaram em lados opostos (`side A` vs `side B`).
  - Calcula vitórias de cada um, empates, gols marcados por cada jogador nesses confrontos e tag divertida (*"Freguês oficial"* quando diferença ≥ 3 vitórias; *"Clássico equilibrado"* caso contrário).
- **Sorteio Balanceado por OVR (`drawBalancedTeams`):**
  - Separa goleiros (`position === 'GOL'`) primeiro e distribui um para cada lado.
  - Ordena os demais jogadores confirmados por `OVR` decrescente (com opção de leve embaralhamento `jitter` ao clicar "Sortear novamente" para variar times mantendo equilíbrio).
  - Aloca cada jogador no time com menor soma de OVR (respeitando diferença máxima de 1 jogador entre os lados).

---

## 7. Information Architecture & Routes

| Rota | Acesso | Função Principal |
| :--- | :--- | :--- |
| `/login` | Público | Login Email/Senha + botão "Entrar com Google" (redireciona preservando `?next=`) |
| `/cadastro` | Público | Criação de conta Email/Senha |
| `/auth/callback` | Público | Troca de `code` OAuth do Supabase por sessão SSR + redirecionamento para `/onboarding` ou `?next=` |
| `/onboarding` | Autenticado | Escolher apelido, posição preferida e customizar **Avatar SVG** |
| `/j/[code]` | Público / Auth | Preview público da pelada (escudo, nome, horário, total de membros) + botão "Entrar na Pelada" |
| `/` | Autenticado | Redireciona para `/times` (ou último time ativo salvo em cookie/preferência) |
| `/times` | Autenticado | Lista de times do usuário + modal/form **Criar Time** + campo **Entrar com Código** |
| `/t/[teamId]` | Membro | **Home do Time**: próximo jogo + confirmação `Vou/Dúvida/Não vou`, atalho Súmula/Sorteio, card pessoal de XP/Streak, último resultado e alerta de votação aberta |
| `/t/[teamId]/rankings` | Membro | **Rankings & Pódio Top 3** (5 abas: Artilheiros, Garçons, MVP, Aproveitamento, Paredão) |
| `/t/[teamId]/elenco` | Membro | **Cartinhas Evolutivas**, Medalhas/Conquistas, **Rivalidade H2H**, convite WhatsApp copiável, gestão de papéis (`Admin`) e adicionar **Jogador Avulso** (`Admin/Capitão`) |
| `/t/[teamId]/jogos` | Membro | **Próximo Jogo** (lista de presença + **Sorteio Balanceado** salvando lados A/B) + **Histórico de Partidas** (cards Racha & Adversário) |
| `/t/[teamId]/jogos/novo` | Admin/Capitão | Agendar próximo jogo ou lançar súmula imediata (Racha Interno ou Contra Adversário) |
| `/t/[teamId]/jogos/[matchId]` | Membro (editar: Admin/Capitão) | **Súmula Rápida Interativa** (placar automático, +1 Gol/+1 Assist/+1 GC/+1 Defesa/Clean Sheet) + **Votação Pós-Jogo** (MVP, Garçom, Paredão, Bagre com botão Abrir/Encerrar Votação para gestores) |
| `/perfil` | Autenticado | Editar perfil, **Editor de Avatar SVG**, alternar tema (**Dia de Jogo / Estádio Noturno**) e sair |

### Regras de Experiência Web + Mobile
- **Desktop (`≥ 1024px`):** Sidebar fixa à esquerda com seletor de time, links das 4 áreas principais, card de Streak/XP e botão de tema.
- **Mobile (`< 1024px`):** Header compacto com seletor de time + Streak/Nível e **Bottom Tab Bar** com 5 posições (Início, Rankings, **FAB central `+`** para novo jogo/súmula, Elenco, Jogos).
- **Votação Pós-Jogo (nossa chamada):** Um jogador pode alterar seu voto livremente enquanto `voting_status = 'open'`; não pode votar em si mesmo nas categorias positivas (`mvp`, `garcom`, `paredao`), mas pode (se quiser brincar!) votar em si mesmo no `bagre`.

---

## 8. Error Handling & Setup Experience

- Se `NEXT_PUBLIC_SUPABASE_URL` ou `NEXT_PUBLIC_SUPABASE_ANON_KEY` estiverem ausentes, exibir uma tela de diagnóstico amigável ("Configure seu Supabase em 2 passos") apontando para `.env.example` e `supabase/migrations/0001_initial_schema.sql` — sem crash genérico de runtime.
- Todas as Server Actions retornam `{ ok: true, data }` ou `{ ok: false, error: string }` com mensagens amigáveis no tom FutNaldos e feedback via Toasts 3D.

---

## 9. Left to the Builder

- Organização granular dos subcomponentes React (`src/components/ui/`, `src/components/gamification/`, `src/components/match/`).
- Detalhes de implementação dos ícones PWA e manifest.
- Estrutura dos arquivos de teste unitário em Vitest (`src/lib/domain/*.test.ts`).
- Implementação exata do redirecionamento do último time visitado (cookie HTTP ou `localStorage`).
