# FutNaldos — Avulsos na Súmula, Colunas Time A/B com Drag-and-Drop & Votação Exclusiva para Membros

**Date:** 2026-12-17  
**Status:** Approved

---

## 1. Intent & Why

Em rachas entre amigos, frequentemente entram jogadores avulsos (que não têm conta no time) para completar os times. Hoje, o gestor precisa sair da súmula, ir até `/elenco` cadastrar o avulso, voltar para a partida e ainda alternar lados em uma grade única sem separação visual entre Time A e Time B. Esta entrega permite lançar avulsos direto na súmula no time escolhido, organizar visualmente Time A × Time B com drag-and-drop e botão de 1 clique, e manter avulsos fora da votação pós-jogo.

---

## 2. Decisions Agreed (via `/grill-me`)

1. **Ciclo de vida do avulso:** salvo na lista de avulsos do time (`team_members` com `is_guest = true, left_at = null`) para reutilização em futuros jogos, mantendo-se fora do ranking oficial por padrão.
2. **Organização Time A × Time B (`mode === 'racha'`):** duas colunas lado a lado no desktop (empilhadas no mobile), com **drag-and-drop** nativo entre colunas e **botão rápido de 1 clique (`⇄ Mover`)** para mobile/touch. No modo `adversario`, mantém lista única (todos no Lado A).
3. **Criação rápida inline na súmula:** formulário com **Nome** (obrigatório), **Posição** (padrão `CORINGA`) e **Time (`A` ou `B`)** no modo Racha, entrando imediatamente na coluna escolhida sem perder edições locais. Na seção de adicionar membros já existentes, botões rápidos `+ Time A` / `+ Time B` (e drag direto para as colunas).
4. **Avulsos fora da votação pós-jogo:** somente membros cadastrados (`!member.isGuest`) concorrem a MVP, Garçom, Paredão e Bagre — aplicado na UI, na Server Action (`castVoteAction`) e em RLS (`0004_exclude_guests_from_voting.sql`).
5. **Permissões:** Admin e Capitão (`isManager`), consistente com a edição da súmula e o cadastro de avulsos no Elenco.
