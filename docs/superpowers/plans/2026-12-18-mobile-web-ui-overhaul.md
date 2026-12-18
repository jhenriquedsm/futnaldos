# FutNaldos Mobile & Web UI Overhaul Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Corrigir todas as quebras de layout mobile (incluindo o estouro de grid na Home), modernizar a ergonomia responsiva das telas densas (Home, Rankings, Súmula, Elenco/H2H, Votação, Perfil), elevar o acabamento e centralização do desktop nos temas Light e Dark, e validar todas as telas visualmente com Playwright via rota de preview somente em dev.

**Architecture:** Mantém a identidade Arcade 3D existente (`Fredoka`/`Nunito`, tokens CSS em `globals.css`) e toda a lógica de domínio/Supabase intactas. Primeiro constrói uma rota dev-only `/dev/preview/[[...screen]]` alimentada por `computeTeamMemberProfiles()` para reproduzir o bug e auditar localmente no Playwright; depois aplica correções em camadas — fundação CSS/primitivos, `AppShell` + páginas standalone, Home + Jogos/MatchCard, e Súmula + Rankings + Elenco/H2H/AvatarEditor — finalizando com revisão visual sistemática no Playwright em 4 viewports e 2 temas.

**Tech Stack:** Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, Vitest, Playwright MCP.

**Spec:** [docs/superpowers/specs/2026-12-18-mobile-web-ui-overhaul-design.md](file:///home/lab/Documentos/github/futnaldos/docs/superpowers/specs/2026-12-18-mobile-web-ui-overhaul-design.md)

## Global Constraints

- Zero horizontal overflow (`document.documentElement.scrollWidth <= window.innerWidth`) em `360×800`, `390×844`, `768×1024` e `1440×900` nos temas Light e Dark.
- Nenhuma alteração em `supabase/migrations/*`, `src/lib/domain/*` ou Server Actions de negócio.
- Preservar todos os contratos de testes existentes: `SumulaEditor.test.tsx` (`data-sumula-column="A"/"B"`, `draggable="true"`, `'→ Time B'`, `'← Time A'`, `'Lançar Jogador Avulso na Súmula'`, `'+ Lançar no Time A'`, `'+ A'`, `'+ B'`, `'⚡ Avulso'`, `'+ Lançar Avulso'`, `'+ Adicionar'`), `jogos/page.test.tsx` (`key={nextMatch.id}` em `BalancedDrawWidget` e `DeleteMatchButton`), `AvatarSVG.test.tsx`.
- Rota `/dev/preview` deve chamar `notFound()` quando `process.env.NODE_ENV === 'production'` e não pode ser pública em produção no middleware.
- Inputs e `<select>` interativos devem ter `font-size >= 16px` abaixo de `640px` para evitar zoom automático no iOS Safari.
- Não commitar o arquivo de referência `Captura de tela 2026-12-18 - 10.39.24.png`.

## Review Focus

- **Estouro silencioso em CSS Grid com texto longo:** nomes de times/jogadores extensos, 6+ artilheiros no `MatchCard` e múltiplos vencedores empatados em MVP/Xerife/Bagre não podem esticar colunas em `360px` (coberto nas fixtures de estresse da Task 1 e testado na Task 4 e Task 6).
- **Badge longa em H2H e Votação:** frase de freguês com apelidos longos (`H2HCompare`) e badge `"ENCERRADA · XP CREDITADO"` (`VotingPanel`) devem quebrar/adaptar sem gerar overflow horizontal (coberto na Task 5 e verificado no Playwright na Task 6).
- **Vazamento acidental da rota `/dev/preview` em produção:** se `NODE_ENV === 'production'`, a página deve invocar `notFound()` imediatamente e o middleware não pode tratá-la como rota pública (testado unitariamente na Task 1).
- **Diferença de papel na barra inferior mobile (`AppShell`):** jogador comum (`role === 'player'`) não deve ver FAB redundante levando para `/jogos`, enquanto `admin`/`captain` mantém o FAB `+` com 5 slots alinhados (testado unitariamente na Task 3).
- **Sumiço de emoji no `CrestSVG` e contraste no Dark Mode:** o ícone do escudo não pode depender de `<svg><text>` para emojis e números de destaque não podem usar tokens `-600` escuros sobre `#182338` (testado na Task 2 e revisado visualmente em Dark Mode na Task 6).

---

## File Structure

- **Preview Dev (Task 1):**
  - `src/lib/dev/preview-fixtures.ts` — fixtures determinísticas de estresse processadas por `computeTeamMemberProfiles()`.
  - `src/components/dev/PreviewToolbar.tsx` — barra compacta dev-only para alternar telas e tema no preview.
  - `src/app/dev/preview/[[...screen]]/page.tsx` — roteador dev-only com guard `NODE_ENV === 'production' -> notFound()`.
  - `src/lib/supabase/middleware.ts` — libera `/dev/preview` apenas fora de produção.
  - `src/app/dev/preview/preview.test.ts` — testes do guard de produção e integridade das fixtures.
- **Fundação & Primitivos UI (Task 2):**
  - `src/app/layout.tsx` — `viewportFit: 'cover'`.
  - `src/app/globals.css` — `overflow-x: clip`, tokens de contraste para números (`--stat-*` / `--fn-orange-text`), `.fn-input` 16px no mobile, `.fn-badge-wrap`, `.fn-btn` touch-friendly, `.fn-scroll-x`.
  - `src/components/ui/CrestSVG.tsx` + `src/components/ui/CrestSVG.test.tsx` — escudo SVG + ícone sobreposto em `<span>`.
  - `src/components/ui/ThemeToggleButton.tsx` — botão reutilizável de tema para páginas fora do `AppShell`.
  - `src/components/ui/ToastProvider.tsx` — posicionamento seguro no mobile.
- **Shell & Páginas Standalone (Task 3):**
  - `src/components/layout/AppShell.tsx` + `src/components/layout/AppShell.test.tsx` — wrapper `lg:pl-68` com `<main>` centralizado, header mobile enxuto, bottom bar com safe-area e 4 vs 5 colunas conforme papel.
  - `src/app/times/page.tsx`, `src/components/teams/TeamsHubClient.tsx`, `src/app/perfil/page.tsx`, `src/app/onboarding/page.tsx`, `src/components/auth/AuthForm.tsx`, `src/app/j/[code]/page.tsx`.
- **Home, Jogos, MatchCard & Sorteio (Task 4):**
  - `src/app/t/[teamId]/page.tsx`, `src/components/gamification/DivisionLadder.tsx` (+ test), `src/components/match/AttendanceWidget.tsx`, `src/components/match/MatchCard.tsx` (+ test), `src/app/t/[teamId]/jogos/page.tsx`, `src/app/t/[teamId]/jogos/[matchId]/page.tsx`, `src/app/t/[teamId]/jogos/novo/page.tsx`, `src/components/match/BalancedDrawWidget.tsx`, `src/components/match/NewMatchForm.tsx`, `src/components/match/DeleteMatchButton.tsx`.
- **Súmula, Votação, Rankings, Elenco, H2H & Avatar (Task 5):**
  - `src/components/match/SumulaEditor.tsx`, `src/components/gamification/VotingPanel.tsx`, `src/components/match/RankingsView.tsx` (+ test), `src/components/teams/TeamSquadClient.tsx`, `src/components/gamification/H2HCompare.tsx` (+ test), `src/components/gamification/PlayerCard.tsx`, `src/components/ui/AvatarEditor.tsx`, `src/components/profile/ProfileEditorForm.tsx`, `src/app/t/[teamId]/rankings/page.tsx`, `src/app/t/[teamId]/elenco/page.tsx`.
- **Auditoria Visual Playwright & Verificação Final (Task 6):**
  - Execução no browser headless via Playwright MCP em todas as telas × 4 viewports × Light/Dark + ajustes finos + `npm test`, `npm run lint`, `npm run build`.

---

### Task 1: Dev Preview Harness & Middleware Dev Guard

**Files:**
- Create: `src/lib/dev/preview-fixtures.ts`
- Create: `src/components/dev/PreviewToolbar.tsx`
- Create: `src/app/dev/preview/[[...screen]]/page.tsx`
- Modify: `src/lib/supabase/middleware.ts:50-55`
- Test: `src/app/dev/preview/preview.test.ts`

**Interfaces:**
- Consumes: `computeTeamMemberProfiles` from `@/lib/domain/compute-team-state`, types from `@/types/database`.
- Produces:
  - `PREVIEW_SCREENS: readonly PreviewScreenId[]` (`'home' | 'home-empty' | 'rankings' | 'elenco' | 'jogos' | 'jogo' | 'times' | 'perfil' | 'login'`)
  - `buildPreviewData(): PreviewDataset` in `src/lib/dev/preview-fixtures.ts`
  - `isDevPreviewAllowed(env?: string): boolean` in `src/lib/dev/preview-fixtures.ts`

- [ ] **Step 1: Write the failing test in `src/app/dev/preview/preview.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import {
  buildPreviewData,
  isDevPreviewAllowed,
  PREVIEW_SCREENS,
} from '@/lib/dev/preview-fixtures';

describe('dev preview fixtures & production guard', () => {
  it('blocks dev preview in production and allows in development/test', () => {
    expect(isDevPreviewAllowed('production')).toBe(false);
    expect(isDevPreviewAllowed('development')).toBe(true);
    expect(isDevPreviewAllowed('test')).toBe(true);
  });

  it('builds stress-test team data through computeTeamMemberProfiles', () => {
    const data = buildPreviewData();
    expect(PREVIEW_SCREENS).toContain('home');
    expect(PREVIEW_SCREENS).toContain('home-empty');
    expect(data.profiles.length).toBeGreaterThanOrEqual(8);
    expect(data.profiles.some((p) => p.member.isGuest)).toBe(true);
    expect(data.profiles.some((p) => p.member.nickname.length >= 20)).toBe(true);
    expect(data.matches.some((m) => m.status === 'scheduled')).toBe(true);
    expect(data.matches.some((m) => m.status === 'completed')).toBe(true);
    expect(data.matches.some((m) => m.voting_status === 'open')).toBe(true);
    expect(data.stats.filter((s) => s.match_id === data.completedMatch.id && s.goals > 0).length).toBeGreaterThanOrEqual(6);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/app/dev/preview/preview.test.ts`  
Expected: FAIL because `@/lib/dev/preview-fixtures` does not exist yet.

- [ ] **Step 3: Implement `src/lib/dev/preview-fixtures.ts`**

Export `PREVIEW_SCREENS`, `PreviewScreenId`, `isDevPreviewAllowed(nodeEnv = process.env.NODE_ENV): boolean`, and `buildPreviewData()` returning `{ team, userTeams, userProfile, myMember, profiles, matches, scheduledMatch, completedMatch, attendance, stats, voteTallies, myVotes }`.
Include realistic stress-test members (including a 24-char nickname like `'Ronaldinho da Quarta FC'` and a guest `'Pedrinho Avulso'`), 1 upcoming scheduled match, 1 overdue scheduled match, 2 completed matches (one with 6+ scorers, tied MVP/Xerife winners, and `voting_status: 'open'`), all passed through `computeTeamMemberProfiles()`.

- [ ] **Step 4: Implement `src/components/dev/PreviewToolbar.tsx`, `src/app/dev/preview/[[...screen]]/page.tsx`, and update `src/lib/supabase/middleware.ts`**

- `PreviewToolbar.tsx`: compact floating or collapsible top strip (only rendered in `/dev/preview`) linking to each screen in `PREVIEW_SCREENS` with an option to hide/collapse (`?chrome=0` query param so Playwright screenshots capture pure production-identical layouts without any dev bar!).
- `src/app/dev/preview/[[...screen]]/page.tsx`: first line checks `if (!isDevPreviewAllowed(process.env.NODE_ENV)) notFound();`. Reads `screen` param (default `'home'`) and renders the real `AppShell` + exact page compositions for `home`, `home-empty` (no upcoming match, matching the user's screenshot scenario), `rankings`, `elenco`, `jogos`, `jogo`, `times`, `perfil`, `login`.
- `src/lib/supabase/middleware.ts`: add `(process.env.NODE_ENV !== 'production' && pathname.startsWith('/dev/preview'))` to `isPublic`.

- [ ] **Step 5: Run tests and verify pass**

Run: `npx vitest run src/app/dev/preview/preview.test.ts`  
Expected: PASS (2/2).

- [ ] **Step 6: Commit Task 1**

```bash
git add src/lib/dev/preview-fixtures.ts src/components/dev/PreviewToolbar.tsx src/app/dev/preview src/lib/supabase/middleware.ts
git commit -m "chore: add dev-only preview harness for Playwright UI review"
```

---

### Task 2: Global Foundation, Contrast Tokens, CrestSVG, ThemeToggleButton & ToastProvider

**Files:**
- Modify: `src/app/layout.tsx:37-42`
- Modify: `src/app/globals.css`
- Modify: `src/components/ui/CrestSVG.tsx`
- Create: `src/components/ui/ThemeToggleButton.tsx`
- Modify: `src/components/ui/ToastProvider.tsx:40-56`
- Test: `src/components/ui/CrestSVG.test.tsx`

**Interfaces:**
- Produces:
  - CSS utility classes in `src/app/globals.css`: `.fn-badge-wrap`, `.fn-scroll-x`, and CSS custom properties `--fn-orange-text`, `--stat-green`, `--stat-sky`, `--stat-gold`, `--stat-orange`.
  - `ThemeToggleButton({ compact?: boolean; className?: string }): JSX.Element` in `src/components/ui/ThemeToggleButton.tsx`.
  - `CrestSVG({ config, size, className }: CrestSVGProps): JSX.Element` (same public props, renders shield SVG + overlaid `<span>` for the emoji icon).

- [ ] **Step 1: Write the failing test in `src/components/ui/CrestSVG.test.tsx`**

```tsx
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CrestSVG } from './CrestSVG';

describe('CrestSVG', () => {
  it('renders the shield SVG and an overlaid HTML icon span instead of SVG text for reliable mobile emoji rendering', () => {
    const html = renderToStaticMarkup(
      <CrestSVG config={{ primary: '#58CC02', accent: '#FFC800', icon: '⚽' }} size={40} />
    );

    expect(html).toContain('<svg');
    expect(html).not.toContain('<text');
    expect(html).toContain('<span');
    expect(html).toContain('⚽');
    expect(html).toContain('width:40px');
    expect(html).toContain('height:40px');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/ui/CrestSVG.test.tsx`  
Expected: FAIL because `CrestSVG` still renders `<text>`.

- [ ] **Step 3: Update `CrestSVG.tsx`, `ThemeToggleButton.tsx`, `ToastProvider.tsx`, `layout.tsx`, and `globals.css`**

- `src/components/ui/CrestSVG.tsx`: wrap `<svg>` inside `<span className={`relative inline-flex shrink-0 items-center justify-center select-none ${className}`} style={{ width: `${size}px`, height: `${size}px` }} aria-hidden="true">` and place `<span className="pointer-events-none relative z-10 leading-none" style={{ fontSize: `${Math.round(size * 0.42)}px` }}>{merged.icon}</span>` centered over the absolute `<svg className="absolute inset-0 h-full w-full">`.
- `src/components/ui/ThemeToggleButton.tsx`: client component consuming `useTheme()`, renders accessible button (`aria-label="Alternar tema"`) with `Sun`/`Moon` icons; `compact` renders icon-only (`h-9 w-9` / `rounded-xl`), non-compact renders `.fn-btn.fn-btn-outline.fn-btn-sm` with `'Noturno'` / `'Dia de Jogo'`.
- `src/app/layout.tsx`: add `viewportFit: 'cover'` to `viewport`.
- `src/app/globals.css`:
  - Add `--fn-orange-text: #b85d00`, `--stat-green: #388e00`, `--stat-sky: #0c7bb3`, `--stat-gold: #b87c00`, `--stat-orange: #cc6d00` in `:root` and dark-mode counterparts (`#ffb74d`, `#8ff242`, `#6cd1ff`, `#ffd94d`, `#ffb74d`) in `[data-theme="dark"]`.
  - Add `html, body { overflow-x: clip; }`.
  - Add `touch-action: manipulation; min-height: 44px;` to `.fn-btn`, and `min-height: 36px;` to `.fn-btn-sm`.
  - Ensure `.fn-input` uses `font-size: 16px;` on `< 640px` (`@media (max-width: 639px) { .fn-input { font-size: 16px !important; } }`) so iOS Safari never auto-zooms on focus regardless of `!text-sm`/`!text-xs` utility classes.
  - Add `max-width: 100%;` to `.fn-badge` and add `.fn-badge-wrap { white-space: normal; text-align: center; line-height: 1.3; }`.
  - Add `.fn-scroll-x` hiding scrollbars cleanly (`scrollbar-width: none; -ms-overflow-style: none;` and `&::-webkit-scrollbar { display: none; }`).
- `src/components/ui/ToastProvider.tsx`: update fixed container to `fixed inset-x-4 bottom-24 z-[300] flex flex-col items-center gap-2 pointer-events-none sm:inset-x-auto sm:right-6 sm:items-end lg:bottom-6` and toast box `max-w-sm w-full sm:w-auto text-center sm:text-left`.

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run src/components/ui/CrestSVG.test.tsx`  
Expected: PASS.

- [ ] **Step 5: Commit Task 2**

```bash
git add src/app/layout.tsx src/app/globals.css src/components/ui/CrestSVG.tsx src/components/ui/CrestSVG.test.tsx src/components/ui/ThemeToggleButton.tsx src/components/ui/ToastProvider.tsx
git commit -m "feat: harden global mobile CSS tokens, CrestSVG rendering, toast layout, and theme toggle"
```

---

### Task 3: AppShell Responsive Overhaul & Standalone Pages Polish

**Files:**
- Modify: `src/components/layout/AppShell.tsx`
- Test: `src/components/layout/AppShell.test.tsx`
- Modify: `src/app/times/page.tsx`
- Modify: `src/components/teams/TeamsHubClient.tsx`
- Modify: `src/app/perfil/page.tsx`
- Modify: `src/app/onboarding/page.tsx`
- Modify: `src/components/auth/AuthForm.tsx`
- Modify: `src/app/j/[code]/page.tsx`

**Interfaces:**
- Consumes: `CrestSVG` from `@/components/ui/CrestSVG`, `ThemeToggleButton` from `@/components/ui/ThemeToggleButton`.
- Produces: updated `AppShell` with identical `AppShellProps`.

- [ ] **Step 1: Write the failing test in `src/components/layout/AppShell.test.tsx`**

```tsx
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_CREST_CONFIG, type Team } from '@/types/database';

vi.mock('next/navigation', () => ({
  usePathname: () => '/t/team-1',
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock('@/components/ui/ThemeProvider', () => ({
  useTheme: () => ({ theme: 'dark', toggleTheme: vi.fn() }),
}));

import { AppShell } from './AppShell';

const TEAM: Team = {
  id: 'team-1',
  name: 'FutNaldos de Quarta-Feira FC',
  crest_config: DEFAULT_CREST_CONFIG,
  schedule_label: 'Toda Quarta · 20:00',
  invite_code: 'FUT-CAS6',
  bagre_voting_enabled: true,
  created_by: 'u-1',
  created_at: '2026-12-01T00:00:00Z',
};

describe('AppShell responsive layout', () => {
  it('centers desktop main via lg:pl-68 wrapper and renders 5-col manager bottom nav with FAB', () => {
    const html = renderToStaticMarkup(
      <AppShell
        currentTeam={TEAM}
        userTeams={[TEAM]}
        myRole="admin"
        myLevel={3}
        myStreak={2}
        myXpIntoLevel={120}
        myXpForNextLevel={300}
      >
        <div>Conteúdo</div>
      </AppShell>
    );

    expect(html).toContain('lg:pl-68');
    expect(html).not.toContain('lg:ml-68');
    expect(html).toContain('grid-cols-5');
    expect(html).toContain('Novo Jogo ou Súmula');
    expect(html).toContain('env(safe-area-inset-bottom)');
  });

  it('renders clean 4-col bottom nav without redundant FAB for regular players', () => {
    const html = renderToStaticMarkup(
      <AppShell
        currentTeam={TEAM}
        userTeams={[TEAM]}
        myRole="player"
        myLevel={2}
        myStreak={1}
        myXpIntoLevel={50}
        myXpForNextLevel={200}
      >
        <div>Conteúdo</div>
      </AppShell>
    );

    expect(html).toContain('grid-cols-4');
    expect(html).not.toContain('grid-cols-5');
    expect(html).not.toContain('Ver Jogos');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/layout/AppShell.test.tsx`  
Expected: FAIL because `AppShell` currently uses `lg:ml-68` and always renders `grid-cols-5`.

- [ ] **Step 3: Refactor `src/components/layout/AppShell.tsx`**

- Replace `<main className="... lg:ml-68 ...">` with `<div className="lg:pl-68"><main className="mx-auto w-full max-w-5xl min-w-0 px-3.5 pb-28 pt-4 sm:px-6 lg:px-8 lg:pb-14 lg:pt-8">{children}</main></div>`.
- Mobile top header: `sticky top-0 z-30 flex items-center justify-between gap-2 border-b-2 border-[var(--border-default)] bg-[var(--bg-surface)]/95 backdrop-blur-md px-3 py-2 lg:hidden`. Left side `flex min-w-0 flex-1 items-center gap-2` with `CrestSVG size={32}` + `<select className="min-w-0 flex-1 max-w-[180px] truncate rounded-xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)] px-2 py-1.5 font-display text-sm font-bold">`. Right side `flex shrink-0 items-center gap-1.5` with compact streak/level badges (`🔥 {myStreak}`, `NV {myLevel}`), theme toggle (`h-9 w-9 flex items-center justify-center`), and profile link (`h-9 w-9 flex items-center justify-center`).
- Mobile bottom nav: `fixed inset-x-0 bottom-0 z-40 grid ${isManager ? 'grid-cols-5' : 'grid-cols-4'} items-end border-t-2 border-[var(--border-default)] bg-[var(--bg-surface)]/95 backdrop-blur-md px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden`. When `isManager`, center slot renders the 3D FAB (`-mt-5`) with small `"Novo"` label underneath aligned with the other tabs; when `!isManager`, render the 4 primary tabs cleanly with no duplicate FAB.

- [ ] **Step 4: Polish standalone pages (`times`, `perfil`, `onboarding`, `login`/`AuthForm`, `j/[code]`, `TeamsHubClient`)**

- Add `<ThemeToggleButton compact />` to top headers of `src/app/times/page.tsx`, `src/app/perfil/page.tsx`, `src/app/onboarding/page.tsx`, `src/components/auth/AuthForm.tsx`, and `src/app/j/[code]/page.tsx`.
- Scale headings `text-2xl sm:text-3xl`, paddings `px-4 py-6 sm:py-8` and `p-4 sm:p-6`, and ensure `min-w-0` on grid cards in `TeamsHubClient.tsx` (and `w-full sm:w-auto` on profile card link in `/times`).

- [ ] **Step 5: Run tests to verify pass**

Run: `npx vitest run src/components/layout/AppShell.test.tsx`  
Expected: PASS.

- [ ] **Step 6: Commit Task 3**

```bash
git add src/components/layout/AppShell.tsx src/components/layout/AppShell.test.tsx src/app/times/page.tsx src/components/teams/TeamsHubClient.tsx src/app/perfil/page.tsx src/app/onboarding/page.tsx src/components/auth/AuthForm.tsx src/app/j/[code]/page.tsx
git commit -m "feat: fix desktop centering, mobile AppShell header/bottom-nav, and standalone page responsiveness"
```

---

### Task 4: Home Page, DivisionLadder, AttendanceWidget, MatchCard & Jogos Overhaul

**Files:**
- Modify: `src/app/t/[teamId]/page.tsx`
- Modify: `src/components/gamification/DivisionLadder.tsx`
- Test: `src/components/gamification/DivisionLadder.test.tsx`
- Modify: `src/components/match/AttendanceWidget.tsx`
- Modify: `src/components/match/MatchCard.tsx`
- Test: `src/components/match/MatchCard.test.tsx`
- Modify: `src/app/t/[teamId]/jogos/page.tsx`
- Modify: `src/app/t/[teamId]/jogos/[matchId]/page.tsx`
- Modify: `src/app/t/[teamId]/jogos/novo/page.tsx`
- Modify: `src/components/match/BalancedDrawWidget.tsx`
- Modify: `src/components/match/NewMatchForm.tsx`
- Modify: `src/components/match/DeleteMatchButton.tsx`

**Interfaces:**
- Consumes: CSS tokens `--stat-green`, `--stat-sky`, `--stat-gold`, `--stat-orange`, `.fn-badge-wrap` from Task 2.
- Produces: unchanged public prop signatures for `DivisionLadder`, `AttendanceWidget`, `MatchCard`, `BalancedDrawWidget`, `NewMatchForm`, `DeleteMatchButton`.

- [ ] **Step 1: Write failing tests in `DivisionLadder.test.tsx` and `MatchCard.test.tsx`**

```tsx
// src/components/gamification/DivisionLadder.test.tsx
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DivisionLadder } from './DivisionLadder';

describe('DivisionLadder responsive grid', () => {
  it('spans the 5th league across 2 columns on mobile so no orphan card remains', () => {
    const html = renderToStaticMarkup(<DivisionLadder totalXp={200} />);
    expect(html).toContain('col-span-2 sm:col-span-1');
    expect(html).toContain('Lenda');
  });
});
```

```tsx
// src/components/match/MatchCard.test.tsx
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_AVATAR_CONFIG, type MatchRow, type NormalizedMember } from '@/types/database';

vi.mock('next/link', () => ({
  default: ({ children, className, href }: { children: React.ReactNode; className?: string; href: string }) => (
    <a href={href} className={className}>{children}</a>
  ),
}));

import { MatchCard } from './MatchCard';

describe('MatchCard responsive overflow guards', () => {
  it('uses minmax(0,1fr) score grid, wrapping badges, and line-clamped scorers list', () => {
    const member: NormalizedMember = {
      id: 'm1',
      teamId: 't1',
      userId: 'u1',
      role: 'player',
      isGuest: false,
      isActive: true,
      displayName: 'Ronaldinho da Quarta FC',
      nickname: 'Ronaldinho da Quarta FC',
      position: 'ATA',
      avatar: DEFAULT_AVATAR_CONFIG,
      joinedAt: '2026-12-01T00:00:00Z',
      leftAt: null,
    };
    const match: MatchRow = {
      id: 'match-1',
      team_id: 't1',
      mode: 'racha',
      status: 'completed',
      played_at: '2026-12-17T23:00:00Z',
      location: 'Arena Society Central',
      team_a_name: 'Time Coletes Amarelos',
      team_b_name: 'Sem Colete Futebol Clube',
      score_a: 10,
      score_b: 8,
      voting_status: 'finished',
      created_by: 'u1',
      created_at: '2026-12-17T12:00:00Z',
    };

    const html = renderToStaticMarkup(
      <MatchCard
        teamId="t1"
        match={match}
        membersById={new Map([[member.id, member]])}
        stats={[{ id: 's1', match_id: 'match-1', member_id: 'm1', side: 'A', goals: 3, assists: 1, own_goals: 0, saves: 0, clean_sheet: false }]}
        tallies={[{ match_id: 'match-1', category: 'mvp', nominee_member_id: 'm1', vote_count: 4 }]}
      />
    );

    expect(html).toContain('grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]');
    expect(html).toContain('whitespace-nowrap');
    expect(html).toContain('fn-badge-wrap');
    expect(html).toContain('line-clamp-2');
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/components/gamification/DivisionLadder.test.tsx src/components/match/MatchCard.test.tsx`  
Expected: FAIL.

- [ ] **Step 3: Implement fixes in Home, `DivisionLadder`, `AttendanceWidget`, `MatchCard`, and Jogos pages/widgets**

- `src/app/t/[teamId]/page.tsx`:
  - Main grid: `grid gap-6 lg:grid-cols-[minmax(0,1fr)_272px]`, with `min-w-0 space-y-5` on left column and `min-w-0 flex flex-col items-center gap-3` on right column.
  - Hero card: `p-4 sm:p-6`, `text-2xl sm:text-3xl`, full-width CTAs on mobile (`w-full sm:w-auto`).
  - Stat cards: `p-3.5 sm:p-4`, high-contrast tokens `text-[var(--stat-green)]`, `text-[var(--stat-sky)]`, `text-[var(--stat-gold)]`, `text-[var(--stat-orange)]`, clean inline-flex alignment for number + emoji.
  - Right column CTA `"Ver Elenco & Conquistas"`: `w-full max-w-[258px]` matching `PlayerCard` width.
- `src/components/gamification/DivisionLadder.tsx`:
  - Keep `grid grid-cols-2 gap-2.5 sm:grid-cols-5`, add `idx === LEAGUES.length - 1 ? 'col-span-2 sm:col-span-1' : ''` and `min-w-0` on each league tile.
- `src/components/match/AttendanceWidget.tsx`:
  - `grid w-full grid-cols-3 gap-1.5 rounded-2xl border-2 border-white/30 bg-black/20 p-1.5 sm:inline-flex sm:w-auto` with `min-h-[40px] justify-center` buttons.
- `src/components/match/MatchCard.tsx`:
  - Outer card `min-w-0`. Header inner badge container adds `flex-wrap gap-1.5`.
  - Scoreboard row: `grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 p-3.5 sm:p-4 text-center` with `min-w-0` on both team columns and `whitespace-nowrap rounded-2xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-1.5 font-display tabular text-xl font-bold sm:px-4 sm:py-2 sm:text-3xl` on score pill.
  - Scorers: `line-clamp-2 break-words`. Award badges: add `fn-badge-wrap`.
- `src/app/t/[teamId]/jogos/page.tsx`, `src/app/t/[teamId]/jogos/[matchId]/page.tsx`, `src/app/t/[teamId]/jogos/novo/page.tsx`:
  - `min-w-0` on grid containers/cards, responsive `text-2xl sm:text-3xl`, full-width primary CTA on mobile where appropriate, preserving `key={nextMatch.id}` on `BalancedDrawWidget` and `DeleteMatchButton`.
- `src/components/match/BalancedDrawWidget.tsx`, `NewMatchForm.tsx`, `DeleteMatchButton.tsx`:
  - Responsive paddings (`p-4 sm:p-5`), `min-w-0` in draw columns, `min-h-[38px]` attendance chips with `max-w-full truncate`, full-width action buttons on mobile where helpful.

- [ ] **Step 4: Run tests to verify pass (including existing `jogos/page.test.tsx`)**

Run: `npx vitest run src/components/gamification/DivisionLadder.test.tsx src/components/match/MatchCard.test.tsx src/app/t/[teamId]/jogos/page.test.tsx`  
Expected: PASS.

- [ ] **Step 5: Commit Task 4**

```bash
git add src/app/t/[teamId]/page.tsx src/components/gamification/DivisionLadder.tsx src/components/gamification/DivisionLadder.test.tsx src/components/match/AttendanceWidget.tsx src/components/match/MatchCard.tsx src/components/match/MatchCard.test.tsx src/app/t/[teamId]/jogos src/components/match/BalancedDrawWidget.tsx src/components/match/NewMatchForm.tsx src/components/match/DeleteMatchButton.tsx
git commit -m "feat: fix Home mobile grid overflow and refine MatchCard, DivisionLadder, and Jogos layouts"
```

---

### Task 5: Súmula Rápida, VotingPanel, Rankings, Elenco, H2H & AvatarEditor

**Files:**
- Modify: `src/components/match/SumulaEditor.tsx`
- Modify: `src/components/gamification/VotingPanel.tsx`
- Modify: `src/components/match/RankingsView.tsx`
- Test: `src/components/match/RankingsView.test.tsx`
- Modify: `src/components/teams/TeamSquadClient.tsx`
- Modify: `src/components/gamification/H2HCompare.tsx`
- Test: `src/components/gamification/H2HCompare.test.tsx`
- Modify: `src/components/gamification/PlayerCard.tsx`
- Modify: `src/components/ui/AvatarEditor.tsx`
- Modify: `src/components/profile/ProfileEditorForm.tsx`
- Modify: `src/app/t/[teamId]/rankings/page.tsx`
- Modify: `src/app/t/[teamId]/elenco/page.tsx`

**Interfaces:**
- Consumes: `.fn-scroll-x`, `.fn-badge-wrap`, `--stat-*` tokens from Task 2.
- Produces: unchanged public props for all modified components; preserves 100% of `SumulaEditor.test.tsx` contracts.

- [ ] **Step 1: Write failing tests in `RankingsView.test.tsx` and `H2HCompare.test.tsx`**

```tsx
// src/components/match/RankingsView.test.tsx
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buildPreviewData } from '@/lib/dev/preview-fixtures';
import { RankingsView } from './RankingsView';

describe('RankingsView responsive layout', () => {
  it('renders scrollable mobile tabs, mobile card list (sm:hidden), and desktop table (hidden sm:block)', () => {
    const { profiles } = buildPreviewData();
    const html = renderToStaticMarkup(<RankingsView profiles={profiles} />);

    expect(html).toContain('fn-scroll-x');
    expect(html).toContain('sm:hidden');
    expect(html).toContain('hidden sm:block');
  });
});
```

```tsx
// src/components/gamification/H2HCompare.test.tsx
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buildPreviewData } from '@/lib/dev/preview-fixtures';
import { H2HCompare } from './H2HCompare';

describe('H2HCompare responsive layout', () => {
  it('uses minmax(0,1fr) comparison grid and wrapping fregues badge to prevent mobile overflow', () => {
    const { profiles, matches, stats, myMember } = buildPreviewData();
    const html = renderToStaticMarkup(
      <H2HCompare
        profiles={profiles}
        matches={matches}
        stats={stats}
        defaultMemberAId={myMember.member.id}
      />
    );

    expect(html).toContain('grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]');
    expect(html).toContain('fn-badge-wrap');
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/components/match/RankingsView.test.tsx src/components/gamification/H2HCompare.test.tsx`  
Expected: FAIL.

- [ ] **Step 3: Refactor `SumulaEditor.tsx` and `VotingPanel.tsx`**

- `SumulaEditor.tsx`:
  - Card padding `p-4 sm:p-5`.
  - Mode switcher: `grid w-full grid-cols-2 gap-1 rounded-2xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)] p-1 sm:inline-flex sm:w-auto`.
  - Placar Automático: `grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-4 rounded-2xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)] p-3 sm:p-4 text-center`, using `text-[var(--stat-green)]` and `text-[var(--stat-sky)]` on score digits, `min-w-0` on side divs.
  - Columns grid: `grid gap-4 lg:grid-cols-2` with `min-w-0` on each column and player card; hide `⠿` span with `hidden lg:inline` while keeping `draggable={isDraggable}` on the card.
  - Inline guest form: `grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center` where guest name spans `col-span-2 sm:flex-1`, position and side toggle sit cleanly side-by-side, and submit button spans `col-span-2 w-full sm:w-auto`.
  - Available members grid: `min-w-0` on items, search input full width on mobile.
  - Save footer: stack cleanly on mobile with `w-full sm:w-auto` on the save button.
- `VotingPanel.tsx`:
  - Header title + status badge wrapper adds `flex-wrap` (`flex flex-wrap items-center gap-2`), badge gets `fn-badge-wrap` if needed, category cards have `min-w-0`, action buttons `w-full sm:w-auto`.

- [ ] **Step 4: Refactor `RankingsView.tsx`, `TeamSquadClient.tsx`, `H2HCompare.tsx`, `PlayerCard.tsx`, `AvatarEditor.tsx`, `ProfileEditorForm.tsx`, and `rankings`/`elenco` page headers**

- `RankingsView.tsx`:
  - Tabs bar: `fn-scroll-x -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0` with `shrink-0` on each `.fn-chip`.
  - Podium: `grid grid-cols-3 items-end gap-2 sm:gap-3` with `min-w-0` on each slot, responsive padding `p-2 sm:p-2.5` and `text-xl sm:text-2xl`.
  - Mobile list (`<div className="divide-y divide-[var(--border-default)] overflow-hidden rounded-2xl border-2 border-[var(--border-default)] sm:hidden">`) showing rank, avatar, nickname + position badge + compact subtitle, and right-aligned value (`text-[var(--stat-green)]`).
  - Desktop table wrapped in `<div className="hidden sm:block overflow-x-auto rounded-2xl border-2 border-[var(--border-default)]">` with `text-[var(--stat-green)]`.
- `H2HCompare.tsx`:
  - Selector bar: `grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:flex sm:w-auto`.
  - Score comparison: `grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-3 text-center` with `min-w-0` on columns, `truncate` on nicknames, `text-[var(--stat-green)]` / `text-[var(--stat-sky)]` on win counts.
  - Freguês badge: add `fn-badge-wrap`.
- `TeamSquadClient.tsx`:
  - `min-w-0` on top 2-col grid cards; responsive guest form (`grid grid-cols-1 gap-2 sm:flex sm:flex-wrap`); clean member management row wrapping; `text-xl sm:text-2xl` section headers.
- `AvatarEditor.tsx`:
  - Sticky compact preview bar on mobile (`sticky top-3 z-10 flex flex-row items-center gap-3 rounded-2xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)]/95 p-3 shadow-sm backdrop-blur-sm sm:static sm:flex-col sm:p-4 sm:shadow-none`) + `h-9 w-9 sm:h-8 sm:w-8` swatches.
- `PlayerCard.tsx`:
  - Ensure `min-w-0` and safe truncation on long team/player names.
- `rankings/page.tsx` & `elenco/page.tsx`: `text-2xl sm:text-3xl`.

- [ ] **Step 5: Run all unit tests to verify pass**

Run: `npm test`  
Expected: All Vitest suites PASS (including `SumulaEditor.test.tsx`, `RankingsView.test.tsx`, `H2HCompare.test.tsx`, `MatchCard.test.tsx`, `DivisionLadder.test.tsx`, `AppShell.test.tsx`, `CrestSVG.test.tsx`, `preview.test.ts`).

- [ ] **Step 6: Commit Task 5**

```bash
git add src/components/match/SumulaEditor.tsx src/components/gamification/VotingPanel.tsx src/components/match/RankingsView.tsx src/components/match/RankingsView.test.tsx src/components/teams/TeamSquadClient.tsx src/components/gamification/H2HCompare.tsx src/components/gamification/H2HCompare.test.tsx src/components/gamification/PlayerCard.tsx src/components/ui/AvatarEditor.tsx src/components/profile/ProfileEditorForm.tsx src/app/t/[teamId]/rankings/page.tsx src/app/t/[teamId]/elenco/page.tsx
git commit -m "feat: optimize Sumula, Voting, Rankings, Squad, H2H, and AvatarEditor for mobile and dark mode"
```

---

### Task 6: Playwright Visual & Overflow Review Across Viewports + Iterative Polish + Final Verification

**Files:**
- Any UI files requiring fine-tuning discovered during Playwright visual inspection.

- [ ] **Step 1: Start local dev server (`npm run dev` on port 3000)**

Run as background daemon and wait until `http://localhost:3000/dev/preview/home` responds HTTP 200.

- [ ] **Step 2: Run systematic Playwright audit across all 9 preview screens × viewports (`360×800`, `390×844`, `768×1024`, `1440×900`) × Light & Dark themes**

For each screen (`home`, `home-empty`, `rankings`, `elenco`, `jogos`, `jogo`, `times`, `perfil`, `login`) with `?chrome=0`:
- Assert via `browser_evaluate`: `document.documentElement.scrollWidth <= window.innerWidth` (zero horizontal overflow).
- Check `browser_console_messages` for zero React hydration or runtime errors.
- Capture key screenshots (especially `home-empty` dark `390×844`, `home` light/dark `360×800` & `1440×900`, `rankings` `390×844` & `1440×900`, `jogo` Súmula+Votação `390×844` & `1440×900`, `elenco` H2H `390×844`, `perfil` `390×844`) into the scratch artifact directory and visually inspect EVERY screenshot via `read_file`.

- [ ] **Step 3: Apply polish fixes for any visual/contrast/alignment issue spotted in Playwright screenshots**

Re-capture and visually confirm each fix in Playwright. Stop the dev server cleanly when done.

- [ ] **Step 4: Run full verification suite (`superpowers:verification-before-completion`)**

Run:
- `npm test` — Expected: all tests PASS
- `npm run lint` — Expected: 0 errors, 0 warnings
- `npm run build` — Expected: production build succeeds cleanly (and `/dev/preview` returns 404 when `NODE_ENV === 'production'`)
- `git status` — confirm `Captura de tela 2026-12-18 - 10.39.24.png` is NOT staged/committed.

- [ ] **Step 5: Commit any polish fixes from Playwright review**

```bash
git add -A
git reset -- "Captura de tela 2026-12-18 - 10.39.24.png"
git commit -m "polish: refine mobile and desktop visuals after Playwright review"
```
