# FutNaldos — Revisão & Melhoria Completa de Frontend (Mobile & Web)

**Date:** 2026-12-18  
**Status:** Approved  
**Branch:** `feat/ovr-fin-pas-def-xerife` (ou branch dedicada ao iniciar a implementação)

---

## 1. Intent & Why

O FutNaldos já possui toda a lógica de gamificação, súmula, rankings, elenco e votação funcionando, mas a experiência visual no **mobile** apresenta quebras severas de layout (confirmadas em produção via captura de tela da Home) e o **web (desktop)** tem desalinhamentos estruturais e oportunidades claras de polimento.

Na tela Home mobile, a ausência de `min-w-0` na coluna principal do CSS Grid somada a badges com `white-space: nowrap` e listas longas no `MatchCard` estica o conteúdo além da largura da tela — cortando metade dos cards de estatísticas e da Trilha de Ligas para fora da viewport. Problemas semelhantes se repetem em Rankings, Súmula, H2H, Votação e na barra superior/inferior. No desktop, `lg:ml-68` sobrescreve `mx-auto`, deixando o conteúdo colado à esquerda em telas largas, e vários números de destaque usam tokens `-600` com baixo contraste no modo escuro.

O objetivo é tornar o FutNaldos sólido, confortável no polegar e sem nenhum overflow em celulares (360px–430px), ao mesmo tempo em que eleva o acabamento, centralização, contraste e hierarquia no desktop (1024px–1440px+), validando **todas as telas** visualmente com Playwright antes da conclusão.

---

## 2. Goals, Non-goals & Anti-goals

### Goals
- **Zero overflow horizontal** (`document.documentElement.scrollWidth <= window.innerWidth`) em todas as telas e estados de dados (incluindo nomes longos, muitos goleadores e múltiplos vencedores de prêmios) em viewports `360×800`, `390×844`, `768×1024` e `1440×900`, nos temas **Light** e **Dark**.
- **Mobile-first ergonomia real:** áreas de toque confortáveis (≥ 40–44px nas ações principais), safe-area na barra inferior (`env(safe-area-inset-bottom)`), inputs ≥ 16px no mobile (sem zoom automático no iOS Safari) e layouts adaptados ao celular (ex.: Rankings em cards/lista compacta no mobile em vez de tabela com scroll horizontal, placar da Súmula com `1fr auto 1fr`, `DivisionLadder` sem item órfão).
- **Acabamento Web (Desktop):** centralização real do workspace ao lado da sidebar fixa, melhor ritmo de espaçamento/tipografia, contraste nítido no tema escuro e acesso consistente ao tema/navegação fora do `AppShell` (`/times`, `/perfil`, `/onboarding`, `/login`, `/j/[code]`).
- **Auditoria e revisão reproduzíveis com Playwright:** rota de preview **somente em desenvolvimento** (`/dev/preview`) renderizando os componentes reais do app com fixtures realistas + casos extremos, permitindo screenshots e asserções automatizadas de layout no `localhost` sem poluir o banco de produção (`FUT-CAS6`).

### Non-goals
- Alterações de schema/migrations no Supabase, RLS, regras de negócio ou cálculos de domínio (`src/lib/domain/*`).
- Reescrita da identidade visual (o tema **Arcade Gamificado Vibrante** com `Fredoka` + `Nunito` + bordas 3D táteis de `futnaldos-design-system.html` permanece).
- Criação de conta ou escrita de dados de teste no banco de produção do time `FUT-CAS6`.

### Anti-goals
- Quebrar contratos existentes de testes unitários (`SumulaEditor.test.tsx`, `jogos/page.test.tsx`, `AvatarSVG.test.tsx` e demais suites Vitest).
- Expor a rota `/dev/preview` em builds de produção (`NODE_ENV === 'production'` deve retornar `notFound()`).
- Esconder conteúdo quebrado com `overflow: hidden` cego que corta texto legível em vez de corrigir o fluxo responsivo.

---

## 3. Constraints

- **Stack:** Next.js 15 (App Router), React 19, TypeScript strict, Tailwind CSS v4 (`@import "tailwindcss";`), Vitest.
- **Sem `.env.local` local:** o ambiente local não possui credenciais do Supabase; a verificação local com Playwright deve funcionar sem depender do Supabase.
- **Compatibilidade com testes existentes:**
  - `SumulaEditor` precisa manter `data-sumula-column="A"` / `"B"`, `draggable="true"` para gestores em `racha`, textos `'→ Time B'`, `'← Time A'`, `'Lançar Jogador Avulso na Súmula'`, `'+ Lançar no Time A'`, `'+ A'`, `'+ B'`, `'⚡ Avulso'`, `'+ Lançar Avulso'`, `'+ Adicionar'`, e esconder edição/drag para não-gestores.
  - `MatchesPage` precisa manter `key={nextMatch.id}` em `BalancedDrawWidget` e `DeleteMatchButton`.
- **Arquivo temporário fora do commit:** `Captura de tela 2026-12-18 - 10.39.24.png` na raiz é apenas referência visual e não deve ser commitado (nem removido sem aviso).

---

## 4. Approaches Considered

| Abordagem | Descrição | Trade-offs | Decisão |
|-----------|-----------|------------|---------|
| **1. Upgrade Completo Mobile + Web + Preview Dev pro Playwright** | Corrige todas as quebras estruturais (`min-w-0`, badges, header/bottom-bar, iOS zoom, `CrestSVG`), adapta a ergonomia mobile das telas densas (Home, Rankings, Súmula, Elenco/H2H, Votação, AvatarEditor), melhora centralização e contraste dark-mode no desktop e cria rota `/dev/preview` (somente dev) para auditoria visual com Playwright em múltiplos viewports e temas. | Escopo completo preservando arquitetura, identidade Arcade e todos os testes; validação local usa fixtures determinísticas em vez do banco real. | **Escolhida** |
| **2. Correção Cirúrgica (Só Bugs Quebrados)** | Corrige apenas estouros críticos (`min-w-0`, badges, placar, centralização desktop) mantendo tabela em scroll no mobile, `DivisionLadder` órfão e botões soltos na Súmula. | Diff menor e mais rápido, mas entrega experiência apenas "funcional" sem resolver ergonomia mobile nem evoluir o web. | Descartada |
| **3. Upgrade Completo + Teste Live contra Supabase Local (`.env.local`)** | Mesmas melhorias da Abordagem 1, validando diretamente contra o banco do time `FUT-CAS6` com usuário de teste. | Testa ponta a ponta com dados reais, porém exige `.env.local` local e cria membro de teste no time real `FUT-CAS6`. | Descartada |

---

## 5. Detailed Design

### 5.1 Fundação Global, Tokens & Primitivos (`globals.css`, `layout.tsx`, `CrestSVG.tsx`, `ToastProvider.tsx`)

1. **Viewport & Overflow Guard (`src/app/layout.tsx`, `src/app/globals.css`):**
   - Adicionar `viewportFit: 'cover'` ao `export const viewport` em `layout.tsx`.
   - Em `html, body`: garantir `overflow-x: clip` (em vez de `hidden`, para preservar `position: sticky`) e `overscroll-behavior-y: none` ou padrão limpo sem quebrar pull-to-refresh; usar `overflow-x: clip` para blindagem sem matar sticky.
   - Padronizar tokens semânticos de destaque numérico que funcionam bem em **Light e Dark**:
     - Adicionar `--fn-orange-text: #b85d00;` no light e `--fn-orange-text: #ffb74d;` no dark (além dos existentes `--fn-green-text`, `--fn-sky-text`, `--fn-gold-text`, `--fn-purple-text`, `--fn-coral-text`).
     - Substituir usos de `text-[var(--fn-green-600)]`, `text-[var(--fn-sky-600)]`, `text-[var(--fn-gold-600)]` em números sobre cards por `--fn-*-text` (ou token dedicado `--stat-green`, `--stat-sky`, `--stat-gold`, `--stat-orange` que mantém cor vibrante no light e alta legibilidade no dark).
2. **Prevenção de Zoom iOS & Touch Targets (`globals.css`):**
   - `.fn-input`: `font-size: 16px` no mobile (`@media (max-width: 639px)`) ou `16px` padrão com `sm:text-[15px]` onde compacto, evitando o zoom forçado do iOS Safari ao focar `<input>` / `<select>`. Remover `!text-xs` / `!text-sm` em inputs no mobile (usar `text-base sm:text-sm` ou `text-base sm:text-xs`).
   - `.fn-badge`: manter `white-space: nowrap` apenas como padrão seguro com `max-w-full`, e criar variante utilitária `.fn-badge-wrap` (`white-space: normal; text-align: center;`) para badges que carregam frases dinâmicas longas (ex.: frase de freguês no `H2HCompare`, badges de vencedores múltiplos no `MatchCard`).
   - `.fn-btn`: garantir `min-height: 44px` no padrão e `min-height: 36px` no `.fn-btn-sm` (com `touch-action: manipulation` para eliminar delay de clique/zoom duplo em botões rápidos da Súmula).
   - Utilitário `.fn-scroll-x` para barras de abas/chips deslizáveis no mobile com scrollbar oculta (`scrollbar-width: none; -webkit-overflow-scrolling: touch;`).
3. **`CrestSVG.tsx`:**
   - Corrigir o sumiço do ícone dentro do escudo em dispositivos móveis/headless: substituir o `<text>{merged.icon}</text>` vulnerável por renderização híbrida estável (container `relative inline-flex items-center justify-center shrink-0` com o `<svg>` do escudo ao fundo e o ícone/emoji em um `<span>` centralizado sobreposto com `leading-none select-none`, mantendo exatamente a mesma assinatura `CrestSVGProps`).
4. **`ToastProvider.tsx`:**
   - Container responsivo: `fixed inset-x-4 bottom-24 z-[300] flex flex-col items-center gap-2 pointer-events-none sm:inset-x-auto sm:right-6 sm:items-end lg:bottom-6` com `max-w-sm w-full sm:w-auto`, impedindo estouro à esquerda em telas estreitas e respeitando a bottom nav no mobile.

### 5.2 Navegação & Shell (`AppShell.tsx` + Header Utilitário para Páginas Fora do Time)

1. **Desktop (`lg:`):**
   - **Corrigir centralização:** substituir `<main className="mx-auto max-w-5xl ... lg:ml-68">` por um wrapper `<div className="lg:pl-68"><main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-4 sm:px-6 lg:px-8 lg:pb-14 lg:pt-8">`. Assim o conteúdo fica realmente centralizado na área útil em monitores de 1280px, 1440px e 1920px.
   - **Sidebar:** manter largura `w-68` (`272px`), polir o header da marca + seletor de time, melhorar espaçamento do card de Streak/XP e destacar claramente o link de Perfil e alternância de tema.
2. **Mobile Top Header (`< lg`):**
   - Layout enxuto e garantido em `360px`: `gap-2 px-3 py-2`, lado esquerdo `flex min-w-0 flex-1 items-center gap-2` com `CrestSVG` (`size={32}`) e `<select>` com `min-w-0 flex-1 max-w-[175px] truncate text-base sm:text-sm` (ou altura controlada com `text-[15px]`/`text-base` sem zoom), lado direito `flex shrink-0 items-center gap-1.5` contendo pill compacta unificada de progresso (`🔥 {streak}` + `NV {level}` com `tabular-nums`, ocultando excesso de padding), botão de tema (`h-9 w-9`) e botão de perfil (`h-9 w-9`).
3. **Mobile Bottom Tab Bar (`< lg`):**
   - Adicionar `pb-[max(0.5rem,env(safe-area-inset-bottom))]` e fundo translúcido com blur sutil (`bg-[var(--bg-surface)]/95 backdrop-blur-md`).
   - Alinhar os 5 itens em `grid-cols-5 items-end`: quando `isManager`, o botão central `+` é um FAB 3D tátil com rótulo `"Novo"` abaixo (ou integrado de forma alinhada); quando jogador comum (`!isManager`), o slot central vira um atalho útil diferente de "Jogos" — ou `grid-cols-4` limpo sem botão redundante apontando para `/jogos` (escolha de design: **`grid-cols-4` limpo para não-gestores**, eliminando a redundância de 2 botões levando para `/jogos`, e **`grid-cols-5` com FAB central "+ Novo" para gestores**).
4. **Páginas standalone (`/times`, `/perfil`, `/onboarding`, `/login`, `/cadastro`, `/j/[code]`):**
   - Criar um componente leve `ThemeToggleButton` reutilizável e incluí-lo no topo de `/times`, `/perfil`, `/onboarding` e `/login` (canto superior discreto) para que o usuário consiga trocar o tema mesmo fora de `/t/[teamId]`.

### 5.3 Tela Home do Time (`src/app/t/[teamId]/page.tsx` + `DivisionLadder.tsx` + `AttendanceWidget.tsx`)

1. **Correção do estouro raiz:**
   - Adicionar `min-w-0` no container principal do grid: `<div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_272px]">` e `min-w-0` em ambos os filhos diretos.
2. **Hero Card:**
   - Padding responsivo `p-4 sm:p-6`, título `text-2xl sm:text-3xl leading-tight`, meta-badges com `flex-wrap gap-2`.
   - Em estado com jogo agendado: `AttendanceWidget` ocupa largura cheia em grid de 3 colunas iguais no mobile (`grid grid-cols-3 w-full sm:inline-flex sm:w-auto`), garantindo botões proporcionais e fáceis de tocar; link `"🎲 Ver Lista / Súmula"` fica `w-full sm:w-auto`.
   - Em estado sem jogo agendado: CTA `"+ Novo Jogo / Súmula"` fica `w-full sm:w-auto`.
3. **Cards de Stats (2×2 no mobile, 4×1 em `sm+`):**
   - Padding compacto `p-3.5 sm:p-4`, cores com contraste validado no Dark Mode, alinhamento vertical limpo entre número e emoji (`inline-flex items-center justify-center gap-1`).
4. **Trilha de Ligas (`DivisionLadder.tsx`):**
   - No mobile (`< sm`), em vez de `grid-cols-2` que deixa a 5ª liga (**Lenda**) órfã na 3ª linha, usar **grid de 2 colunas com o 5º item (`Lenda`) ocupando `col-span-2`** (destacando a liga máxima como um banner de topo/final em largura cheia!) — e `sm:grid-cols-5` com `sm:col-span-1` no tablet/desktop.
   - Assim todas as 5 ligas ficam visíveis de relance sem scroll escondido e com simetria perfeita!
5. **Cartinha (`PlayerCard`) & Ordem:**
   - Coluna direita centralizada com largura consistente (`w-full max-w-[260px]` tanto na cartinha quanto no botão `"Ver Elenco & Conquistas"`, evitando o botão esticar 100% enquanto a cartinha fica estreita no mobile).
   - No `PlayerCard`, garantir `min-w-0`, evitar que o subtítulo ou badge de liga estoure em 360px.

### 5.4 Jogos, `MatchCard` & Sorteio (`jogos/page.tsx`, `MatchCard.tsx`, `BalancedDrawWidget.tsx`, `NewMatchForm.tsx`, `DeleteMatchButton.tsx`)

1. **`MatchCard.tsx`:**
   - Header interno das badges com `flex-wrap gap-1.5` (hoje falta `flex-wrap` na linha 58).
   - Placar central em `grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]` com placar `whitespace-nowrap px-3 py-1.5 text-xl sm:px-4 sm:py-2 sm:text-3xl`, dando espaço real aos nomes dos times sem quebrar `"10 × 12"` em duas linhas.
   - Lista de goleadores com `line-clamp-2` (em vez de `truncate` rígido que participa de `min-content` e corta tudo após o 2º nome).
   - Badges de MVP / Xerife / Bagre usando `.fn-badge-wrap` para múltiplos empatados não causarem overflow.
2. **`BalancedDrawWidget.tsx`:**
   - Padding responsivo `p-4 sm:p-5`, botões de ação (`Sortear Times` / `Salvar Divisão`) com `w-full sm:w-auto` em grupo flex wrap.
   - Chips de presença com toque mais confortável (`min-h-[38px]`, truncamento seguro para apelidos muito longos).
   - Colunas do sorteio com `min-w-0` e nomes truncáveis.
3. **`MatchesPage` & `MatchDetailPage`:**
   - Títulos responsivos `text-2xl sm:text-3xl`, `min-w-0` em todos os grids (`md:grid-cols-2`).
   - Ações do cabeçalho de detalhe (`CONCLUÍDO` + `Excluir Jogo`) organizadas com `flex-wrap` e confirmação inline (`DeleteMatchButton`) que se adapta limpo em telas estreitas.

### 5.5 Súmula Rápida & Votação (`SumulaEditor.tsx`, `VotingPanel.tsx`)

1. **`SumulaEditor.tsx`:**
   - **Placar Automático:** trocar `grid-cols-3` por `grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-2 sm:gap-4 p-3 sm:p-4`. Inputs de nome do time com `min-w-0 text-base sm:text-sm`. No modo `adversario`, botões `−` e `+` confortáveis ao lado do número sem comprimir o nome.
   - **Seletor de Modo (`Racha Interno` / `Contra Adversário`):** `grid grid-cols-2 w-full sm:inline-flex sm:w-auto` para ocupar 100% da largura de forma equilibrada no mobile.
   - **Colunas Time A / Time B:** adicionar `min-w-0` nas colunas e nos cards. Ocultar a alça visual `⠿` em telas pequenas (`hidden lg:inline`) e ajustar o texto auxiliar para mencionar o botão de mover no mobile e arrastar no desktop — mantendo `draggable={isDraggable}` no DOM para preservar 100% o contrato de drag-and-drop e os testes existentes.
   - **Controles do Jogador na Súmula:** organizar os botões de estatística em um layout compacto e previsível com toque fácil (`touch-manipulation`, espaçamento uniforme e tamanho mínimo confortável), mantendo os controles de decremento discretos ao lado de cada contador ativo e `Clean Sheet` claro.
   - **Bloco Avulso inline:** no mobile, usar grid/stack limpo (`grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center`) onde Nome ocupa linha inteira, Posição + Time A/B dividem a linha seguinte com proporção limpa e o botão `+ Lançar no Time A/B` fecha em largura cheia no mobile (`w-full sm:w-auto`).
   - **Bloco Adicionar Membros:** busca `text-base sm:text-xs`, cards com `min-w-0` e botões `+ A` / `+ B` confortáveis.
   - **Rodapé de Salvar:** empilhar checkbox + botão `"✅ Salvar Súmula & Distribuir XP"` em `w-full sm:w-auto` no mobile.
2. **`VotingPanel.tsx`:**
   - Header do painel com `flex-wrap` no título + badge de status (`ABERTA · VOTO ANÔNIMO` / `ENCERRADA · XP CREDITADO`) para nunca estourar `360px`.
   - Grid de categorias `grid gap-4 md:grid-cols-2` com `min-w-0` nos cards.
   - Cards de candidatos: `min-w-0`, porcentagem e contagem sempre alinhadas à direita com `shrink-0`.

### 5.6 Rankings (`RankingsView.tsx`)

1. **Abas de categoria:**
   - No mobile: barra horizontal deslizável (`fn-scroll-x -mx-4 px-4 sm:mx-0 sm:px-0 flex gap-2 overflow-x-auto pb-1.5 sm:flex-wrap`) com `shrink-0` em cada chip, evitando empilhar 3 linhas caóticas de filtros antes do conteúdo.
   - Checkbox `"Incluir avulsos"` alinhado de forma limpa abaixo/ao lado sem quebrar o ritmo.
2. **Pódio Top 3:**
   - Ajustar gap e paddings no mobile (`gap-2 sm:gap-3`, padding interno `p-2 sm:p-2.5`), avatar responsivo (`size={44}` no mobile ou escala CSS proporcional `h-12 w-12 sm:h-15 sm:w-15`), `min-w-0` em cada coluna do `grid-cols-3`, `truncate` no apelido e fonte escalada (`text-xl sm:text-2xl`) para caber com folga em `360px`.
3. **Lista de Ranking Completa (Mobile Cards vs. Desktop Table):**
   - **Mobile (`< sm`):** renderizar lista vertical nativa de cards/linhas compactas (`divide-y` dentro do container arredondado), exibindo: posição (`1º`), avatar (`32px`), nome + badge de posição (`ATA`, `MEI`...) + subtítulo em 1–2 linhas compactas à esquerda, e o valor principal em destaque à direita (`shrink-0`). **Zero scroll horizontal!**
   - **Tablet/Desktop (`sm+`):** manter a tabela completa atual com alinhamento refinado, contraste dark-mode corrigido e hover sutil.

### 5.7 Elenco, H2H, Perfil & Avatar (`TeamSquadClient.tsx`, `H2HCompare.tsx`, `AvatarEditor.tsx`, `ProfileEditorForm.tsx`)

1. **`TeamSquadClient.tsx`:**
   - `min-w-0` nos cards de Convite WhatsApp e Jogador Avulso.
   - Formulário de avulso no mobile em stack limpo (input full-width, select + botão abaixo).
   - Grid de cartinhas: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3` centralizado com borda de seleção limpa.
   - Gestão de membros: layout responsivo onde nome + meta ficam no topo/esquerda (`min-w-0`) e seletor de papel + botão Remover ficam alinhados na linha sem apertar o nome.
2. **`H2HCompare.tsx`:**
   - Seletores `Jogador A VS Jogador B`: no mobile `grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 w-full sm:flex sm:w-auto`, inputs `w-full min-w-0 text-base sm:text-sm`.
   - Bloco de placar H2H: `grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-2 sm:gap-3`, avatares levemente menores no mobile (`48px` visual via CSS ou responsivo), nomes com `truncate`, contagem de gols com texto conciso (`{n} gols`).
   - Badge de freguês: usar `.fn-badge-wrap` para textos longos quebrarem em 2 linhas centralizadas em vez de estourarem a largura da tela!
3. **`AvatarEditor.tsx`:**
   - No mobile, preview do personagem compacto e **sticky** (`sticky top-3 z-10 sm:static`) em barra horizontal (`flex-row items-center gap-3 p-3 sm:flex-col sm:p-4`) para o usuário ver as mudanças de cabelo, barba e acessórios em tempo real sem ficar rolando pra cima e pra baixo!
   - Swatches com tamanho de toque confortável (`h-9 w-9 sm:h-8 sm:w-8`).

### 5.8 Páginas Standalone (`/times`, `/perfil`, `/onboarding`, `/login`, `/cadastro`, `/j/[code]`)

- Ajustar paddings (`px-4 py-6 sm:py-8`), tamanhos de título (`text-2xl sm:text-3xl`) e grids com `min-w-0`.
- Em `/times`: header com perfil + botão de tema bem alinhados no mobile (card de perfil `w-full sm:w-auto`).
- Em `/perfil`: botão `"Sair da Conta"` + toggle de tema organizados limpos no header.
- Em `/j/[code]` e `/login`: paddings responsivos (`p-4 sm:p-6`), cards `p-5 sm:p-7` para não espremer em 360px.

### 5.9 Preview Dev & Protocolo de Review com Playwright

1. **Rota Dev-Only (`/dev/preview` e `/dev/preview/[screen]`):**
   - `src/app/dev/preview/layout.tsx` e `src/app/dev/preview/[[...screen]]/page.tsx`:
     - Primeira linha do Server Component: `if (process.env.NODE_ENV === 'production') notFound();`
     - Em `src/lib/supabase/middleware.ts`: liberar `pathname.startsWith('/dev/preview')` apenas quando `process.env.NODE_ENV !== 'production'`.
   - Fixtures ricas e realistas em `src/lib/dev/preview-fixtures.ts` (somente importadas pela rota dev), passando pelo **próprio motor `computeTeamMemberProfiles()`** do domínio para dados 100% autênticos, incluindo casos extremos:
     - Apelidos longos (ex.: `"Ronaldinho Gaúcho da Quarta"`), time com nome longo, 6+ artilheiros no `MatchCard`, múltiplos empatados em MVP/Xerife, jogo agendado + jogos pendentes atrasados + votação aberta, modo `racha` e modo `adversario`, avulsos e titulares.
   - Telas navegáveis via barra discreta ou URL direta:
     - `/dev/preview/home` (estado com jogo agendado + pendência + votação aberta)
     - `/dev/preview/home-empty` (estado igual ao print do usuário: sem próximo jogo, dark mode, último jogo com vários goleadores!)
     - `/dev/preview/rankings`
     - `/dev/preview/elenco`
     - `/dev/preview/jogos`
     - `/dev/preview/jogo` (Detalhe com Sorteio + Súmula + Votação)
     - `/dev/preview/times`
     - `/dev/preview/perfil`
     - `/dev/preview/login`
2. **Auditoria Visual & Review com Playwright:**
   - Capturar **baseline ANTES** (ou verificar `home-empty` reproduzindo exatamente o bug do print!) e **DEPOIS** em:
     - Mobile estreito: `360×800`
     - Mobile padrão: `390×844`
     - Tablet: `768×1024`
     - Desktop largo: `1440×900`
   - Rodar script de avaliação via `browser_evaluate` em **cada tela × viewport × tema (Light & Dark)** checando:
     - `document.documentElement.scrollWidth <= window.innerWidth` (0px de overflow)
     - Nenhum card/badge/botão cortado fora da viewport
     - Nenhuma mensagem de erro no console
     - Inspecionar visualmente os screenshots com `read_file` para revisar estética, alinhamento, espaçamento e contraste (e iterar em qualquer imperfeição encontrada!).

---

## 6. What's Left to the Builder

- Organização exata de classes Tailwind utilitárias e micro-animações/transições dentro da paleta Arcade existente.
- Ordem de decomposição das tarefas no plano de implementação (`superpowers:writing-plans`) e execução de testes Vitest + lint + build + Playwright review.
- Ajuste fino de espaçamentos/tamanhos descobertos durante a inspeção visual dos screenshots no Playwright.
