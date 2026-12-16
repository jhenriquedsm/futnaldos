# FutNaldos — Evolução de Perfil, Posição LAT & Avatar Arcade

**Date:** 2026-12-16  
**Status:** Approved

---

## 1. Intent & Why

Evoluir a personalização de jogador no **FutNaldos** (`/perfil`, `/onboarding` e cadastro de jogadores avulsos) para refletir melhor o elenco real da pelada e aumentar a resenha do grupo: incluir a posição **Lateral (`LAT`)**, incluir os colegas **carecas** com estilo, criar a brincadeira do modo **"Chefenaldo"** (cabeça maior) e enriquecer o catálogo de acessórios e barba combináveis.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Adicionar a posição **`LAT` (Lateral)** no enum PostgreSQL (`0002_add_lat_position.sql`), tipos TypeScript, validação Zod, cálculo de OVR (perfil Ala Equilibrado) e seletores de Perfil, Onboarding e Jogador Avulso.
- Adicionar opção **Careca ✨** (sem cabelo + brilhinho estiloso arcade) junto ao seletor de cabelo.
- Adicionar seletor de **Tamanho da Cabeça** (`Normal` vs `Chefenaldo`, ~30–35% maior), combinável com Careca, Barba e qualquer acessório.
- Adicionar **Barba** como controle independente (`Sem` / `🧔 Barba`), usando a cor selecionada em Cabelo/Barba para combinar perfeitamente com Careca + Chefenaldo + qualquer acessório.
- Adicionar **5 novos acessórios** ao catálogo existente (além de Barba independente): `🤠 Chapéu de Couro`, `🧢 Boné`, `🐟 Chapéu de Bagre`, `😇 Auréola` e `🎧 Fone de Ouvido`.
- Manter **100% de retrocompatibilidade** com `avatar_config` JSONB já salvo em perfis antigos.

### Non-Goals
- Múltiplos estilos de cabelo além de Clássico e Careca ✨ (ex: moicano, black power).
- Empilhar múltiplos acessórios de cabeça ao mesmo tempo (continua 1 acessório principal + Barba independente).
- Mudar o fluxo de autenticação, times ou telas fora de Perfil/Onboarding/Avatar/Elenco (avulso).

### Anti-Goals
- Cortar acessórios altos (`Coroa`, `Chapéu de Couro`, `Auréola`, `Chapéu de Bagre`) nas bordas do `viewBox="0 0 64 64"` quando o modo `Chefenaldo` estiver ativo.
- Quebrar perfis antigos no Supabase que não possuem os novos campos (`hairStyle`, `headSize`, `beard`) no JSONB.
- Distorcer espessura de traço (`strokeWidth`) do estilo arcade entre cabeça, corpo e acessórios.

---

## 3. Constraints

- **Banco de dados:** `public.player_position` é um `ENUM` no PostgreSQL — exige migration incremental idempotente (`supabase/migrations/0002_add_lat_position.sql`) com `ALTER TYPE public.player_position ADD VALUE IF NOT EXISTS 'LAT';` (sem alterar `0001_initial_schema.sql`).
- **Retrocompatibilidade JSONB:** `AvatarSVG`, `ProfileEditorForm` e `updateMyProfile` devem aceitar perfis antigos sem `hairStyle`, `headSize` e `beard`, preenchendo defaults via `DEFAULT_AVATAR_CONFIG`.
- **Qualidade:** Atualizar e rodar testes unitários em Vitest cobrindo `LAT` em `player-card.ts` e normalização/geometria do avatar; manter `npm run lint` e `npm run build` verdes.

---

## 4. Approaches Considered

| Abordagem | Resumo | Trade-offs | Decisão |
| :--- | :--- | :--- | :--- |
| **A. `AvatarConfig` retrocompatível + Geometria Parametrizada + Migration `0002`** | Campos opcionais (`hairStyle`, `headSize`, `beard`) + novos IDs em `accessory`; `AvatarSVG` calcula coordenadas de cabeça/rosto/cabelo/barba/acessórios a partir do modo `normal` vs `chefenaldo`; migration SQL `0002` adiciona `'LAT'`. | Exige atenção às coordenadas SVG para cada acessório nos dois tamanhos, mas mantém `strokeWidth` uniforme, legibilidade em 32px–96px e zero cortes no `viewBox`. | **Escolhida** |
| **B. `transform="scale()"` no grupo da cabeça** | Aplicar escala SVG (~1.3x) sobre o `<g>` da cabeça/acessórios no modo `chefenaldo`. | Mais rápido de codar, porém engorda os contornos de forma inconsistente com a camisa/borda e comprime acessórios altos contra o topo do quadro. | Descartada |

---

## 5. Design Decisions

### 5.1 Posição `LAT` (Lateral)
- **Enum & Schema:** `PlayerPosition = 'GOL' | 'ZAG' | 'LAT' | 'MEI' | 'ATA' | 'CORINGA'`.
- **Label nos formulários:** `🏃 LAT` (Perfil/Onboarding em `ProfileEditorForm.tsx`) e `<option value="LAT">LAT</option>` (Avulsos em `TeamSquadClient.tsx`).
- **Peso de OVR (`src/lib/domain/player-card.ts`):**
  - `LAT: { FIN: 0.08, PAS: 0.22, DRI: 0.15, DEF: 0.30, FIS: 0.25 }` (soma = `1.00`).
  - Bônus defensivo: `GOL` / `ZAG` mantêm `+8 DEF`; `LAT` recebe `+5 DEF`.

### 5.2 Modelo de Dados do Avatar (`AvatarConfig`)
```ts
export type AvatarAccessory =
  | 'none'
  | 'crown'
  | 'headband'
  | 'gloves'
  | 'glasses'
  | 'cangaceiro'
  | 'cap'
  | 'bagre_hat'
  | 'halo'
  | 'headphones';

export interface AvatarConfig {
  bg: string;
  skin: string;
  hair: string;
  hairStyle?: 'classic' | 'bald'; // default: 'classic'
  headSize?: 'normal' | 'chefenaldo'; // default: 'normal'
  beard?: boolean; // default: false
  shirt: string;
  accessory: AvatarAccessory;
}
```
- `DEFAULT_AVATAR_CONFIG` define `hairStyle: 'classic'`, `headSize: 'normal'`, `beard: false`, `accessory: 'none'`.
- `hair` continua sendo a cor de cabelo **e barba**, permitindo escolher a cor da barba mesmo quando `hairStyle === 'bald'`.

### 5.3 Geometria Parametrizada no `AvatarSVG` (`viewBox="0 0 64 64"`)
- **Normal:** cabeça circular `cx=32, cy=30, rx=13.5, ry=13.5` (ou equivalente atual), deixando folga confortável no topo para acessórios altos.
- **Chefenaldo (~30–35% maior):** cabeça oval/larga `cx=32, cy=31, rx=18.5, ry=17.5` com olhos e sorriso reposicionados proporcionalmente; topo em `y ≈ 13.5`, garantindo ~11px de margem superior dentro da borda para `Coroa`, `Chapéu de Couro`, `Boné`, `Chapéu de Bagre` e `Auréola` sem cortar.
- **Careca ✨ (`hairStyle === 'bald'`):** oculta o `<path>` do cabelo e desenha dois risquinhos/brilhos brancos semitransparentes curvos no quadrante superior esquerdo da cabeça.
- **Barba (`beard === true`):** desenha barba/cavanhaque arcade acompanhando a curvatura inferior do rosto (adaptada a `rx/ry`), preenchida com `merged.hair` e contorno `#1E293B`, com sorriso visível sobre a barba.
- **Novos acessórios SVG (adaptados a `normal` e `chefenaldo`):**
  - `cangaceiro`: chapéu de couro nordestino característico (aba virada frontal com estrelinhas/tachinhas douradas em marrom couro `#92400E` / `#B45309`).
  - `cap`: boné arcade azul/vermelho com aba lateral estilosa.
  - `bagre_hat`: peixinho/chapéu de bagre divertido apoiado no topo da cabeça.
  - `halo`: auréola dourada brilhante flutuando acima da cabeça.
  - `headphones`: arco sobre a cabeça + conchas laterais sobre as orelhas acompanhando `rx`.

### 5.4 Layout do `AvatarEditor` (Text Sketch)
```text
+--------------------+  Fundo:    [●] [●] [●] [●] [●] [●]
|                    |  Pele:     [●] [●] [●] [●] [●]
|   [ AvatarSVG ]    |  Cabeça:   [Normal] [🗿 Chefenaldo]
|      (96px)        |  Cabelo:   [✨ Careca] | [●] [●] [●] [●] [●]
|   Seu Personagem   |  Barba:    [Sem] [🧔 Barba]
|                    |  Camisa:   [●] [●] [●] [●] [●] [●]
+--------------------+  Acessório:
                        [Sem] [👑 Coroa] [🔴 Faixa] [🧤 Luvas] [🕶️ Óculos]
                        [🤠 Cangaceiro] [🧢 Boné] [🐟 Bagre] [😇 Auréola] [🎧 Fone]
```
- Quando `hairStyle === 'bald'` e `beard === false`, clicar em qualquer cor de cabelo volta automaticamente para `hairStyle: 'classic'` (UX intuitiva!). Quando `hairStyle === 'bald'` e `beard === true`, clicar em uma cor de cabelo muda a cor da barba mantendo **Careca ✨** (e há indicação visual clara "Cabelo / Cor da Barba").

---

## 6. Left to the Builder

- Detalhes finos dos paths SVG de cada acessório e calibração visual exata das curvas dentro do `viewBox 64×64`.
- Helper de normalização/geometria interna do `AvatarSVG` (caso extraído para facilitar testes unitários em Vitest).
- Atualização da seção de migrations no `README.md` mencionando `0002_add_lat_position.sql`.
