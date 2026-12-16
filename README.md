# ⚽ FutNaldos — Sua Pelada Semanal Gamificada

Aplicação Web & Mobile (PWA) construída em **Next.js (App Router) + TypeScript + Tailwind CSS v4 + Supabase (Auth & PostgreSQL com RLS)** baseada no Design System [futnaldos-design-system.html](./futnaldos-design-system.html).

## Funcionalidades Principais
- **Autenticação Supabase:** Email/Senha + Google OAuth + Onboarding com editor de **Avatar SVG**.
- **Múltiplos Times & Convites:** Crie peladas com escudo customizável, gere link/código pronto pro WhatsApp (`/j/FUT-XXXX`), gerencie papéis (`Admin`, `Capitão`, `Jogador`) e cadastre **Jogadores Avulsos** sem conta.
- **Pelada Híbrida:** Registre tanto **Racha Interno** (*Time Coletes vs Sem Colete*) quanto jogos **Contra Adversário**.
- **Presença & Sorteio Balanceado:** Confirmação `Vou / Dúvida / Não vou` + sorteio que separa goleiros (`GOL`) e equilibra o OVR dos times.
- **Súmula Rápida:** Placar automático por gols/gols contra, assistências, defesas e Clean Sheet.
- **Gamificação Completa:** Cartinha Evolutiva (4 raridades, OVR e 5 atributos), XP/Níveis/5 Ligas, Streak semanal (`+20% XP`), 6 Conquistas, 5 Rankings com Pódio Top 3 (com filtro para avulsos e mínimo de 3 jogos em Aproveitamento), Rivalidade Head-to-Head (H2H) e **Votação Pós-Jogo 100% anônima no banco** (*Craque/MVP*, *Garçom*, *Paredão* e *Bagre*).
- **Temas:** Light (**Dia de Jogo**) + Dark (**Estádio Noturno**).

---

## Como Configurar o Supabase (2 Minutos)

1. Crie um projeto gratuito em [supabase.com](https://supabase.com).
2. No painel do Supabase, vá em **SQL Editor → New Query** e execute em ordem o conteúdo de:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_add_lat_position.sql`
3. *(Opcional)* Para habilitar **"Continuar com Google"**, ative o provider Google em **Authentication → Providers → Google** e adicione `http://localhost:3000/auth/callback` (e sua URL da Vercel) em **Authentication → URL Configuration → Redirect URLs**.
4. Copie `.env.example` para `.env.local` e preencha:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=SUA-ANON-KEY
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```
5. Rode localmente:
   ```bash
   npm install
   npm run dev
   ```

## Scripts Úteis
- `npm run dev` — servidor de desenvolvimento
- `npm test` — suíte de testes unitários do motor de gamificação (Vitest)
- `npm run lint` — verificação ESLint
- `npm run build` — build de produção Next.js
