# Profile, LAT Position & Avatar Arcade Evolution Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the `LAT` (Lateral) position across DB, OVR calculation, and forms, plus evolve the FutNaldos SVG avatar with `Careca ✨`, `Chefenaldo` head size, independent `Barba`, and 5 new accessories (`Chapéu de Couro`, `Boné`, `Chapéu de Bagre`, `Auréola`, `Fone de Ouvido`).

**Architecture:** Extend `AvatarConfig` JSONB with optional backwards-compatible fields (`hairStyle`, `headSize`, `beard`) and 5 new `accessory` IDs, extract pure normalization and head-size geometry calculations into `src/lib/domain/avatar.ts` so `AvatarSVG` scales every feature cleanly without clipping, and add an incremental idempotent SQL migration (`0002_add_lat_position.sql`) for the PostgreSQL `player_position` enum.

**Tech Stack:** Next.js 15 (App Router), React 19, TypeScript strict, Tailwind CSS v4, Zod, Supabase PostgreSQL, Vitest (`react-dom/server` for SVG markup tests).

**Spec:** [2026-12-16-profile-avatar-evolution-design.md](../specs/2026-12-16-profile-avatar-evolution-design.md)

## Global Constraints

- Do not modify `supabase/migrations/0001_initial_schema.sql`; add `'LAT'` via incremental idempotent migration `supabase/migrations/0002_add_lat_position.sql` (`ALTER TYPE public.player_position ADD VALUE IF NOT EXISTS 'LAT';`).
- Maintain 100% backwards compatibility with existing Supabase `profiles.avatar_config` JSONB rows lacking `hairStyle`, `headSize`, or `beard`.
- `LAT` OVR weights must be `{ FIN: 0.08, PAS: 0.22, DRI: 0.15, DEF: 0.30, FIS: 0.25 }` with `+5 DEF` position bonus (`GOL` and `ZAG` remain `+8 DEF`).
- `AvatarSVG` stays inside `viewBox="0 0 64 64"` with uniform arcade stroke styling (`#1E293B`) and no clipped accessories in either `normal` or `chefenaldo` mode.
- Keep `npm test`, `npm run lint`, and `npm run build` passing (install dependencies via `npm install` first if `node_modules` is absent).

## Review Focus

- Legacy `avatar_config` JSONB rows (missing `hairStyle`, `headSize`, `beard`, or `null`/`undefined`) normalize cleanly to `{ hairStyle: 'classic', headSize: 'normal', beard: false }` without throwing or rendering `undefined`.
- Unknown or malformed `accessory`, `hairStyle`, or `headSize` values in persisted JSONB safely fall back to defaults (`'none'`, `'classic'`, `'normal'`), while Zod schemas reject invalid values on write.
- `Careca ✨` + `Barba` UX: clicking a color swatch when `hairStyle === 'bald'` switches back to `'classic'` if `beard === false`, or preserves `'bald'` and updates beard color if `beard === true`.
- `Chefenaldo` geometry keeps head ~30–35% larger than `normal` while leaving top clearance (`headTopY >= 13`) and side margins (`>= 6px`) inside the `2..62` frame so tall accessories (`crown`, `cangaceiro`, `bagre_hat`, `halo`, `cap`) never clip.
- `LAT` is wired everywhere positions are defined or validated: PostgreSQL enum migration `0002`, `PlayerPosition` type, `player-card.ts`, `profile.ts`, `teams.ts`, `ProfileEditorForm.tsx` (`/perfil` and `/onboarding`), and `TeamSquadClient.tsx` (avulsos).

---

### Task 1: `LAT` Position Across SQL Migration, Types, OVR Domain & Server Actions

**Files:**
- Create: `supabase/migrations/0002_add_lat_position.sql`
- Modify: `src/types/database.ts`
- Modify: `src/lib/domain/player-card.ts`
- Modify: `src/app/actions/profile.ts`
- Modify: `src/app/actions/teams.ts`
- Modify: `README.md`
- Test: `src/lib/domain/player-card.test.ts`

**Interfaces:**
- Produces in `src/types/database.ts`:
  - `export type PlayerPosition = 'GOL' | 'ZAG' | 'LAT' | 'MEI' | 'ATA' | 'CORINGA';`
  - `export type AvatarHairStyle = 'classic' | 'bald';`
  - `export type AvatarHeadSize = 'normal' | 'chefenaldo';`
  - `export type AvatarAccessory = 'none' | 'crown' | 'headband' | 'gloves' | 'glasses' | 'cangaceiro' | 'cap' | 'bagre_hat' | 'halo' | 'headphones';`
  - `export interface AvatarConfig { bg: string; skin: string; hair: string; hairStyle?: AvatarHairStyle; headSize?: AvatarHeadSize; beard?: boolean; shirt: string; accessory: AvatarAccessory; }`
  - `export const DEFAULT_AVATAR_CONFIG: Required<AvatarConfig>`

- [ ] **Step 1: Ensure workspace dependencies are installed**

Run: `test -d node_modules || npm install`
Expected: `node_modules` exists and `npx vitest --version` succeeds.

- [ ] **Step 2: Write failing tests for `LAT` position OVR & DEF bonus in `src/lib/domain/player-card.test.ts`**

Add a test `it('calculates LAT ratings with balanced wing-back weights and +5 DEF bonus', ...)` asserting:
- For identical stats (`matchesPlayed: 10, wins: 6, goals: 3, assists: 6, saves: 0, cleanSheets: 2, mvpCount: 1, currentStreak: 4`), `LAT` has `DEF` equal to `MEI.attributes.DEF + 5` and `ZAG.attributes.DEF - 3`.
- `LAT` `overall` equals `Math.round(FIN*0.08 + PAS*0.22 + DRI*0.15 + DEF*0.30 + FIS*0.25)` clamped to `60..99`.
- A brand new `LAT` with `0` matches returns `overall: 65`.

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run src/lib/domain/player-card.test.ts`
Expected: FAIL (TypeScript/runtime failure because `'LAT'` is not in `PlayerPosition` / `POSITION_WEIGHTS` / DEF bonus).

- [ ] **Step 4: Create `supabase/migrations/0002_add_lat_position.sql` and update `README.md`**

Create `supabase/migrations/0002_add_lat_position.sql` containing:
```sql
alter type public.player_position add value if not exists 'LAT';
```
Update `README.md` step 2 to mention running `0001_initial_schema.sql` and `0002_add_lat_position.sql`.

- [ ] **Step 5: Update `src/types/database.ts`, `src/lib/domain/player-card.ts`, `src/app/actions/profile.ts`, and `src/app/actions/teams.ts`**

- In `src/types/database.ts`: add `'LAT'` to `PlayerPosition`; define `AvatarHairStyle`, `AvatarHeadSize`, `AvatarAccessory`, extended `AvatarConfig`, and `DEFAULT_AVATAR_CONFIG: Required<AvatarConfig>` with `hairStyle: 'classic'`, `headSize: 'normal'`, `beard: false`.
- In `src/lib/domain/player-card.ts`: add `LAT: { FIN: 0.08, PAS: 0.22, DRI: 0.15, DEF: 0.3, FIS: 0.25 }` to `POSITION_WEIGHTS` and give `LAT` a `+5` `defPositionBonus` (`GOL` and `ZAG` stay `+8`, others `0`).
- In `src/app/actions/profile.ts`: update `profileSchema` to accept `'LAT'`, optional `hairStyle` (default `'classic'`), optional `headSize` (default `'normal'`), optional `beard` (default `false`), and all 10 `accessory` values.
- In `src/app/actions/teams.ts`: update `addGuestSchema` `guestPosition` enum to include `'LAT'`.

- [ ] **Step 6: Run tests to verify `LAT` passes**

Run: `npx vitest run src/lib/domain/player-card.test.ts`
Expected: PASS (all existing + new `LAT` tests green).

- [ ] **Step 7: Commit Task 1**

```bash
git add docs/superpowers/specs/2026-12-16-profile-avatar-evolution-design.md docs/superpowers/plans/2026-12-16-profile-avatar-evolution.md supabase/migrations/0002_add_lat_position.sql src/types/database.ts src/lib/domain/player-card.ts src/lib/domain/player-card.test.ts src/app/actions/profile.ts src/app/actions/teams.ts README.md
git commit -m "feat: add LAT position migration, OVR weights, and extended AvatarConfig types"
```

---

### Task 2: Avatar Normalization & Parametrized Geometry (`src/lib/domain/avatar.ts`)

**Files:**
- Create: `src/lib/domain/avatar.ts`
- Test: `src/lib/domain/avatar.test.ts`

**Interfaces:**
- Consumes from `src/types/database.ts`: `AvatarAccessory`, `AvatarConfig`, `AvatarHairStyle`, `AvatarHeadSize`, `DEFAULT_AVATAR_CONFIG`.
- Produces in `src/lib/domain/avatar.ts`:
  - `export const VALID_AVATAR_ACCESSORIES: readonly AvatarAccessory[]`
  - `export interface AvatarGeometry { cx: number; cy: number; rx: number; ry: number; eyeOffsetX: number; eyeY: number; mouthY: number; mouthHalfW: number; headTopY: number; headBottomY: number; headLeftX: number; headRightX: number; }`
  - `export function normalizeAvatarConfig(config?: Partial<AvatarConfig> | null): Required<AvatarConfig>`
  - `export function getAvatarGeometry(headSize: AvatarHeadSize): AvatarGeometry`
  - `export function resolveHairColorSelection(current: Required<AvatarConfig>, nextColor: string): Required<AvatarConfig>`

- [ ] **Step 1: Write failing tests in `src/lib/domain/avatar.test.ts`**

Test assertions:
1. `normalizeAvatarConfig(null)` and `normalizeAvatarConfig({ bg: '#000', skin: '#fff', hair: '#111', shirt: '#222', accessory: 'crown' })` (legacy JSONB without new keys) return `hairStyle: 'classic'`, `headSize: 'normal'`, `beard: false`, preserving provided fields.
2. `normalizeAvatarConfig` with unknown runtime values (`accessory: 'laser' as never`, `hairStyle: 'mohawk' as never`, `headSize: 'giant' as never`) falls back to `'none'`, `'classic'`, `'normal'`.
3. `getAvatarGeometry('chefenaldo')` vs `getAvatarGeometry('normal')`:
   - `chefenaldo.rx / normal.rx` is between `1.28` and `1.42` (~30–35% larger).
   - `chefenaldo.headTopY >= 13` (leaves top clearance inside the `2..62` frame for tall accessories) and `chefenaldo.headLeftX >= 8`, `chefenaldo.headRightX <= 56`.
4. `resolveHairColorSelection`:
   - When `hairStyle === 'bald'` and `beard === false`, selecting a hex color sets `hair: nextColor` and switches `hairStyle` to `'classic'`.
   - When `hairStyle === 'bald'` and `beard === true`, selecting a hex color sets `hair: nextColor` and keeps `hairStyle === 'bald'`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/domain/avatar.test.ts`
Expected: FAIL (`Cannot find module './avatar'`).

- [ ] **Step 3: Implement `src/lib/domain/avatar.ts`**

- Define `VALID_AVATAR_ACCESSORIES` matching all 10 `AvatarAccessory` values.
- Implement `normalizeAvatarConfig` validating `hairStyle`, `headSize`, `beard` (`Boolean`), and `accessory`, merging with `DEFAULT_AVATAR_CONFIG`.
- Implement `getAvatarGeometry`:
  - `normal`: `cx: 32, cy: 30, rx: 13.5, ry: 13.5, eyeOffsetX: 4.8, eyeY: 31, mouthY: 36.5, mouthHalfW: 4.8`
  - `chefenaldo`: `cx: 32, cy: 31, rx: 18.2, ry: 17.4, eyeOffsetX: 6.2, eyeY: 32.5, mouthY: 39.5, mouthHalfW: 5.8`
  - Compute `headTopY = cy - ry`, `headBottomY = cy + ry`, `headLeftX = cx - rx`, `headRightX = cx + rx`.
- Implement `resolveHairColorSelection(current, nextColor)` per the bald+beard rule.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/lib/domain/avatar.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit Task 2**

```bash
git add src/lib/domain/avatar.ts src/lib/domain/avatar.test.ts
git commit -m "feat: add avatar normalization, Chefenaldo geometry, and hair/beard selection helpers"
```

---

### Task 3: Render Careca ✨, Chefenaldo, Barba & 5 New Accessories in `AvatarSVG.tsx`

**Files:**
- Modify: `src/components/ui/AvatarSVG.tsx`
- Test: `src/components/ui/AvatarSVG.test.tsx`

**Interfaces:**
- Consumes from `src/lib/domain/avatar.ts`: `normalizeAvatarConfig`, `getAvatarGeometry`.
- Consumes from `src/types/database.ts`: `AvatarConfig`.
- Produces in `src/components/ui/AvatarSVG.tsx`: `export function AvatarSVG({ config, size = 56, className = '' }: AvatarSVGProps)` with `data-avatar-*` attributes on key layers (`data-avatar-head`, `data-avatar-hair`, `data-avatar-bald-shine`, `data-avatar-beard`, `data-avatar-accessory="<id>"`) for clean automated verification.

- [ ] **Step 1: Write failing SVG rendering tests in `src/components/ui/AvatarSVG.test.tsx`**

Use `renderToStaticMarkup` from `'react-dom/server'` to verify:
1. Legacy config renders `<ellipse data-avatar-head="normal"` and `data-avatar-hair="classic"`, without `data-avatar-bald-shine` or `data-avatar-beard`.
2. `hairStyle: 'bald'` renders `data-avatar-bald-shine` and omits `data-avatar-hair`.
3. `headSize: 'chefenaldo'` renders `data-avatar-head="chefenaldo"` with larger `rx`/`ry` than `normal`.
4. `beard: true` renders `data-avatar-beard` filled with `config.hair` alongside `hairStyle: 'bald'` AND `accessory: 'cangaceiro'`.
5. Every accessory in `VALID_AVATAR_ACCESSORIES` except `'none'` renders `data-avatar-accessory="<id>"` cleanly in both `normal` and `chefenaldo` modes.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/ui/AvatarSVG.test.tsx`
Expected: FAIL (missing `data-avatar-*` layers and new accessories).

- [ ] **Step 3: Refactor `src/components/ui/AvatarSVG.tsx` with parametrized geometry and new visual layers**

- Call `normalizeAvatarConfig(config)` and `getAvatarGeometry(merged.headSize)`.
- Render shirt, then head `<ellipse cx={g.cx} cy={g.cy} rx={g.rx} ry={g.ry} data-avatar-head={merged.headSize} ... />`.
- Render classic hair path fitted to `(g.cx, g.cy, g.rx, g.ry)` when `merged.hairStyle === 'classic'`; render two curved white translucent specular shine strokes (`data-avatar-bald-shine`) in upper-left head quadrant when `merged.hairStyle === 'bald'`.
- Render independent beard (`data-avatar-beard`) hugging lower jaw `(g.cx, g.cy, g.rx, g.ry)` filled with `merged.hair` when `merged.beard` is `true`, drawn before mouth (and make mouth stroke light/contrasting when `beard` is dark or keep a friendly cream/white smile cutout so the smile always reads clearly over dark beards!).
- Adapt existing accessories (`crown`, `headband`, `gloves`, `glasses`) to `g` coordinates.
- Implement the 5 new arcade SVG accessories anchored to `g` so nothing clips `viewBox="0 0 64 64"`:
  - `cangaceiro`: leather upturned-brim hat (`#92400E` / `#B45309`) with gold star/stud details (`#FFC800`).
  - `cap`: arcade baseball cap (`#1CB0F6` / `#1489C4`) with front/side visor.
  - `bagre_hat`: comical blue-teal catfish perched on top of head with whiskers and cute eye.
  - `halo`: glowing gold ellipse floating just above `g.headTopY`.
  - `headphones`: band curving over `g.headTopY` with earcups anchored at `g.headLeftX` and `g.headRightX`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/components/ui/AvatarSVG.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit Task 3**

```bash
git add src/components/ui/AvatarSVG.tsx src/components/ui/AvatarSVG.test.tsx
git commit -m "feat: render bald shine, Chefenaldo head, independent beard, and 5 new avatar accessories"
```

---

### Task 4: Wire UI Controls in `AvatarEditor`, `ProfileEditorForm` & `TeamSquadClient` + Full Verification

**Files:**
- Modify: `src/components/ui/AvatarEditor.tsx`
- Modify: `src/components/profile/ProfileEditorForm.tsx`
- Modify: `src/components/teams/TeamSquadClient.tsx`

**Interfaces:**
- Consumes from `src/lib/domain/avatar.ts`: `normalizeAvatarConfig`, `resolveHairColorSelection`.
- Consumes from `src/types/database.ts`: `AvatarAccessory`, `AvatarConfig`, `PlayerPosition`.

- [ ] **Step 1: Update `src/components/ui/AvatarEditor.tsx`**

- Normalize incoming `value` via `normalizeAvatarConfig(value)`.
- Add **Cabeça** chips: `Normal` (`headSize: 'normal'`) and `🗿 Chefenaldo` (`headSize: 'chefenaldo'`).
- Update **Cabelo** section (labeled `Cabelo / Cor da Barba` when `beard` is active, else `Cabelo`):
  - Include `✨ Careca` chip (`hairStyle: 'bald'`) alongside the 5 color swatches.
  - Clicking a color swatch calls `resolveHairColorSelection(normalized, hex)` so selecting a color restores `classic` hair when no beard is active, or updates beard color while staying bald when `beard` is active.
- Add **Barba** chips: `Sem` (`beard: false`) and `🧔 Barba` (`beard: true`).
- Expand **Acessório** chips to all 10 options: `Sem`, `👑 Coroa`, `🔴 Faixa`, `🧤 Luvas`, `🕶️ Óculos`, `🤠 Cangaceiro`, `🧢 Boné`, `🐟 Bagre`, `😇 Auréola`, `🎧 Fone`.

- [ ] **Step 2: Update `src/components/profile/ProfileEditorForm.tsx` and `src/components/teams/TeamSquadClient.tsx`**

- In `src/components/profile/ProfileEditorForm.tsx`:
  - Add `{ id: 'LAT', label: '🏃 LAT' }` right after `ZAG` in `POSITIONS`.
  - Initialize `avatarConfig` with `normalizeAvatarConfig(profile.avatar_config)`.
- In `src/components/teams/TeamSquadClient.tsx`:
  - Add `<option value="LAT">LAT</option>` to the guest position `<select>`.

- [ ] **Step 3: Run full verification suite (tests, lint, production build)**

Run: `npm test && npm run lint && npm run build`
Expected:
- All Vitest tests pass (including `xp.test.ts`, `player-card.test.ts`, `rankings.test.ts`, `team-draw.test.ts`, `avatar.test.ts`, `AvatarSVG.test.tsx`).
- ESLint exits 0 with no errors.
- `next build` compiles all routes cleanly with zero TypeScript errors.

- [ ] **Step 4: Commit Task 4**

```bash
git add src/components/ui/AvatarEditor.tsx src/components/profile/ProfileEditorForm.tsx src/components/teams/TeamSquadClient.tsx
git commit -m "feat: add LAT selector, bald/Chefenaldo/beard controls, and new accessories to profile editor"
```
