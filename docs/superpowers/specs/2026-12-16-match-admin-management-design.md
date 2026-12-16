# FutNaldos — Gestão de Jogos pelo Admin (Exclusão, Agenda Multi-Jogos & Súmula Pós-Jogo)

**Date:** 2026-12-16  
**Status:** Approved

---

## 1. Intent & Why

Resolver dois bloqueios operacionais reportados no uso real do **FutNaldos** por administradores de pelada:

1. **Jogos agendados antigos travando a tela:** um jogo criado para o dia 15 que não ocorreu permaneceu com `status = 'scheduled'` e, sem opção de exclusão, bloqueou a exibição do jogo criado para hoje (dia 16) tanto na Home quanto na aba Jogos.
2. **Incluir membros do time em jogos que já ocorreram:** permitir que o admin adicione facilmente jogadores já cadastrados no time à súmula de uma partida já concluída e lance/corrija suas estatísticas (gols, assistências, defesas, gol contra, clean sheet) sem perder os prêmios de votações já encerradas.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Permitir que **somente Admins** excluam qualquer partida do time (agendada ou concluída), com confirmação em 2 passos, removendo em cascata presença, estatísticas e votos daquela partida.
- Corrigir a seleção e listagem de jogos agendados:
  - Priorizar jogos de hoje/futuros no destaque da Home e da aba Jogos em vez de travar em jogos passados não fechados.
  - Exibir **todos** os jogos agendados e pendentes na aba Jogos (nenhum jogo fica oculto).
  - Avisar na Home quando existir jogo passado ainda pendente de súmula ou exclusão.
- Melhorar a **Súmula** para jogos já ocorridos (e agendados):
  - Separar visualmente **Jogadores na Súmula** da área **Adicionar Membros do Time à Súmula** (com filtro rápido por nome/posição e inclusão em 1 clique).
  - Permitir corrigir contadores com decremento também em defesas (`-Def`) e gol contra (`-GC`).
  - Preservar `voting_status = 'finished'` ao editar a súmula de um jogo cuja votação já foi encerrada (a menos que o gestor opte explicitamente por reabrir a votação).
- Cobrir toda a lógica crítica com testes automatizados em **Vitest**.

### Non-Goals
- Buscar ou convidar usuários globais do app que ainda não sejam membros do time (escopo confirmado: apenas jogadores já membros do time).
- Exclusão lógica (soft-delete / lixeira) de partidas — a exclusão remove definitivamente o registro (já suportado via `ON DELETE CASCADE`).
- Alterar regras de cálculo de XP, OVR ou sorteio equilibrado.

### Anti-Goals
- Permitir exclusão acidental em 1 clique ou permitir que `captain`/`player` excluam partidas.
- Zerar prêmios de MVP/Garçom/Paredão/Bagre ao adicionar um jogador esquecido ou corrigir um gol em um jogo concluído.
- Deixar qualquer partida `scheduled` invisível quando houver 2 ou mais jogos abertos no time.

---

## 3. Constraints

- **Banco / RLS:** `public.matches` hoje possui policy `matches_delete_manager` (`is_team_manager`). Será criada migration incremental idempotente `supabase/migrations/0003_admin_delete_matches.sql` substituindo por `matches_delete_admin` (`is_team_admin`), além de checagem explícita de papel `admin` na Server Action e na UI.
- **Cascata de dados:** `match_attendance`, `match_player_stats` e `match_votes` já possuem `ON DELETE CASCADE` em `match_id` (`0001_initial_schema.sql`).
- **Fuso horário no servidor:** a classificação entre jogo atual/futuro e pendente (passado) não deve depender do fuso local do servidor; usará janela de tolerância fixa de 4 horas em relação ao `now` (`played_at >= now - 4h`).
- **Qualidade:** manter `npm test`, `npm run lint` e `npm run build` verdes.

---

## 4. Approaches Considered

| Abordagem | Resumo | Trade-offs | Decisão |
| :--- | :--- | :--- | :--- |
| **A. Fluxo completo + domínio testável** | Módulo puro `match-schedule.ts` (próximos vs pendentes) + listagem completa de agendados + exclusão admin-only com RLS e confirmação em 2 passos + Súmula dividida em "Na Súmula" e "Adicionar Membros do Time" + preservação de `voting_status = 'finished'`. | Toca Home, Jogos, Detalhe do Jogo, Súmula, Server Actions e migration RLS, mas elimina a causa raiz, facilita muito o uso pós-jogo e permite testes unitários sólidos. | **Escolhida** |
| **B. Enxuta (mínimo de UI)** | Adiciona exclusão, listagem de agendados e correção do bug de votação, mantendo a Súmula em grade única misturada com checkboxes apagados. | Menor diff de UI, mas adicionar membros em jogos passados continua pouco intuitivo conforme o elenco cresce. | Descartada |

---

## 5. Design Decisions

### 5.1 Agenda Multi-Jogos & Pendentes (`src/lib/domain/match-schedule.ts`)
- Função pura `partitionScheduledMatches(matches, now = new Date())`:
  - Considera apenas `status === 'scheduled'`.
  - **Janela de tolerância (decisão técnica):** `OVERDUE_GRACE_MS = 4 * 60 * 60 * 1000` (4 horas).
    - `upcoming`: `played_at >= now - 4h`, ordenado crescente por `played_at` (mais próximo primeiro).
    - `overdue`: `played_at < now - 4h`, ordenado decrescente por `played_at` (pendente mais recente primeiro).
  - `featuredMatch`: `upcoming[0] ?? overdue[0] ?? null`.
  - `featuredIsOverdue`: `true` quando não há `upcoming` e o destaque é um jogo `overdue`.
  - `secondaryScheduled`: todos os demais jogos `scheduled` além do `featuredMatch` (outros futuros + pendentes).
- **Home (`/t/[teamId]`):**
  - Hero exibe `featuredMatch` (com badge `⚠️ JOGO PENDENTE` se `featuredIsOverdue`, ou `📅 PRÓXIMO JOGO` caso contrário).
  - Se houver jogos em `overdue` além do destaque (ex.: dia 15 pendente enquanto o destaque é hoje, dia 16), mostra um alerta compacto com atalho direto para `/t/[teamId]/jogos#pendentes`.
- **Jogos (`/t/[teamId]/jogos`):**
  - Destaque principal com `BalancedDrawWidget` para `featuredMatch` + link `Abrir Súmula` + botão `Excluir Jogo` (se Admin).
  - Nova seção **`📅 Outros Jogos Agendados & Pendentes`** (ancorada em `#pendentes`) listando todos os itens de `secondaryScheduled` com badge clara (`⚠️ PENDENTE` vs `📅 AGENDADO`), link para a partida e botão de exclusão (se Admin).

### 5.2 Exclusão de Partida Apenas para Admin
- **Migration `supabase/migrations/0003_admin_delete_matches.sql`:**
  - `drop policy if exists "matches_delete_manager" on public.matches;`
  - `drop policy if exists "matches_delete_admin" on public.matches;`
  - `create policy "matches_delete_admin" on public.matches for delete using (public.is_team_admin(team_id));`
- **Server Action `deleteMatchAction({ teamId, matchId })`:**
  - Valida UUIDs com Zod, verifica autenticação e confirma que o usuário possui registro ativo (`left_at is null`) com `role = 'admin'` no `teamId`.
  - Exclui em `matches` filtrando por `id` e `team_id` com `.select('id').maybeSingle()`, garantindo que o jogo existia e foi removido.
  - Revalida `/t/${teamId}`, `/t/${teamId}/jogos`, `/t/${teamId}/rankings` e `/t/${teamId}/elenco`.
- **UI (`DeleteMatchButton.tsx`):**
  - Exibido apenas quando `isAdmin === true`.
  - Confirmação inline em 2 cliques (`🗑️ Excluir` → `Confirmar` / `Cancelar`), com aviso extra quando a partida já está `completed` (informa que estatísticas, XP e votos serão recalculados sem essa partida).

### 5.3 Adicionar Membros em Jogo Já Ocorrido & Súmula (`SumulaEditor.tsx` + `saveSumulaAction`)
- **Preservação de votação (`resolveVotingStatusAfterSumulaSave`):**
  - Se `currentVotingStatus === 'finished'` e `openVoting === false` → mantém `'finished'` (não zera prêmios).
  - Se `openVoting === true` → `'open'`.
  - Caso contrário → `'closed'`.
  - Resolvido no servidor em `saveSumulaAction` lendo o `voting_status` atual da partida no banco antes do `update`.
- **UX da Súmula (`SumulaEditor.tsx`):**
  - Sincroniza `rows` caso novos membros do time apareçam após `router.refresh()`, preservando edições locais.
  - **Bloco 1 — Jogadores na Súmula (`included === true`):** mostra apenas participantes incluídos, com seletor de Lado A/B (no modo `racha`), botões `+1 ⚽ / -G`, `+1 🎯 / -A`, `+1 🧤 / -Def`, `+GC / -GC`, `🧱 Clean Sheet` e botão `✕ Remover` da súmula.
  - **Bloco 2 — Adicionar Membros do Time à Súmula (`included === false`, visível para gestores):** busca rápida por nome/apelido/posição + botões `+ Adicionar` para cada membro ativo do elenco (membros cadastrados e avulsos), incluindo o jogador na súmula em 1 clique para lançar suas estatísticas imediatamente.
  - Label da votação adaptada quando `match.voting_status === 'finished'`: `"Reabrir votação pós-jogo (desmarcado mantém resultado já encerrado)"`, iniciando desmarcado.

---

## 6. Verification Plan (What's Left to the Builder)

- **Testes unitários (Vitest):**
  - `src/lib/domain/match-schedule.test.ts`: cenário exato do dia 15 (pendente) + dia 16 (hoje), múltiplos agendados futuros, apenas pendentes, nenhum agendado, limite da janela de 4h e comportamento após exclusão do dia 15.
  - `src/lib/domain/sumula.test.ts`: `resolveVotingStatusAfterSumulaSave` (preservação de `'finished'`, reabertura explícita, novo jogo abrindo/fechando votação) e helpers de inclusão/remoção/filtro de membros na súmula.
  - `src/app/actions/matches.test.ts`: validação, autorização admin-only e tratamento de erro da `deleteMatchAction` (e preservação de `voting_status` em `saveSumulaAction`) com mock do cliente Supabase.
- **Verificação final:** `npm test`, `npm run lint`, `npm run build`.
