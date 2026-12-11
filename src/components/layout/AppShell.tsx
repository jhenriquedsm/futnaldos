'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  CalendarDays,
  Home,
  Moon,
  Plus,
  Sun,
  Trophy,
  UserCircle2,
  Users,
} from 'lucide-react';
import { useTheme } from '@/components/ui/ThemeProvider';
import { CrestSVG } from '@/components/ui/CrestSVG';
import type { Team, TeamRole } from '@/types/database';

interface AppShellProps {
  currentTeam: Team;
  userTeams: Team[];
  myRole: TeamRole;
  myLevel: number;
  myStreak: number;
  myXpIntoLevel: number;
  myXpForNextLevel: number;
  children: React.ReactNode;
}

export function AppShell({
  currentTeam,
  userTeams,
  myRole,
  myLevel,
  myStreak,
  myXpIntoLevel,
  myXpForNextLevel,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();

  const base = `/t/${currentTeam.id}`;
  const isManager = myRole === 'admin' || myRole === 'captain';

  const navItems = [
    { href: base, label: 'Início', icon: Home, exact: true },
    { href: `${base}/rankings`, label: 'Rankings', icon: Trophy, exact: false },
    { href: `${base}/elenco`, label: 'Elenco', icon: Users, exact: false },
    { href: `${base}/jogos`, label: 'Jogos', icon: CalendarDays, exact: false },
  ];

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  const xpPct = Math.min(100, Math.round((myXpIntoLevel / myXpForNextLevel) * 100));

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* DESKTOP SIDEBAR */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-68 flex-col border-r-2 border-[var(--border-default)] bg-[var(--bg-surface)] p-4 lg:flex">
        <div className="mb-4 flex items-center gap-3 border-b-2 border-[var(--border-default)] pb-4">
          <CrestSVG config={currentTeam.crest_config} size={44} />
          <div className="min-w-0 flex-1">
            <div className="font-display text-lg font-bold leading-tight truncate">
              FutNaldos
            </div>
            <select
              aria-label="Trocar de time"
              value={currentTeam.id}
              onChange={(e) => {
                if (e.target.value === '__all__') router.push('/times');
                else router.push(`/t/${e.target.value}`);
              }}
              className="mt-1 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] px-2 py-1 text-xs font-extrabold text-[var(--text-primary)]"
            >
              {userTeams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
              <option value="__all__">⚙️ Gerenciar / Criar time...</option>
            </select>
          </div>
        </div>

        <nav className="flex flex-col gap-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-2xl border-2 px-3.5 py-2.5 font-display text-sm font-bold transition-all ${
                  active
                    ? 'border-[var(--fn-green-500)] bg-[var(--fn-green-100)] text-[var(--fn-green-text)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {isManager && (
          <Link
            href={`${base}/jogos/novo`}
            className="fn-btn fn-btn-primary mt-4 w-full text-sm"
          >
            <Plus className="h-4 w-4" />
            Novo Jogo / Súmula
          </Link>
        )}

        <div className="mt-auto space-y-3 pt-4">
          <div className="rounded-2xl border-2 border-[var(--fn-orange-500)] bg-[var(--fn-orange-100)] p-3">
            <div className="flex items-center justify-between text-xs font-extrabold">
              <span className="font-display text-sm">🔥 {myStreak} seg.</span>
              <span className="fn-badge fn-badge-gold text-[10px]">NV {myLevel}</span>
            </div>
            <div className="xp-track mt-2 !h-3">
              <div className="xp-fill" style={{ width: `${xpPct}%` }} />
            </div>
            <div className="mt-1 text-[11px] font-extrabold text-[var(--text-secondary)]">
              {myXpIntoLevel} / {myXpForNextLevel} XP · {myStreak >= 3 ? '+20% Bônus ON' : 'Jogue 3x p/ bônus'}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="fn-btn fn-btn-outline fn-btn-sm flex-1"
              title="Alternar tema"
            >
              {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              <span>{theme === 'dark' ? 'Noturno' : 'Dia de Jogo'}</span>
            </button>
            <Link
              href="/perfil"
              className="fn-btn fn-btn-outline fn-btn-sm"
              title="Meu Perfil"
            >
              <UserCircle2 className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </aside>

      {/* MOBILE TOP HEADER */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b-2 border-[var(--border-default)] bg-[var(--bg-surface)] px-3.5 py-2.5 lg:hidden">
        <div className="flex items-center gap-2 min-w-0">
          <CrestSVG config={currentTeam.crest_config} size={34} />
          <select
            aria-label="Trocar de time"
            value={currentTeam.id}
            onChange={(e) => {
              if (e.target.value === '__all__') router.push('/times');
              else router.push(`/t/${e.target.value}`);
            }}
            className="max-w-[160px] truncate rounded-xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)] px-2 py-1 font-display text-sm font-bold"
          >
            {userTeams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
            <option value="__all__">+ Todos os Times</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="fn-badge fn-badge-gold !px-2 !py-1 !text-[11px]">
            🔥 {myStreak}
          </span>
          <span className="fn-badge fn-badge-green !px-2 !py-1 !text-[11px]">
            NV {myLevel}
          </span>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Alternar tema"
            className="rounded-xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)] p-1.5"
          >
            {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          <Link
            href="/perfil"
            aria-label="Perfil"
            className="rounded-xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)] p-1.5"
          >
            <UserCircle2 className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {/* MAIN WORKSPACE */}
      <main className="mx-auto max-w-5xl px-4 pb-28 pt-5 lg:ml-68 lg:px-8 lg:pb-14 lg:pt-8">
        {children}
      </main>

      {/* MOBILE BOTTOM TAB BAR + CENTER 3D FAB */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 items-center border-t-2 border-[var(--border-default)] bg-[var(--bg-surface)] px-2 pb-2 pt-1.5 lg:hidden">
        <Link
          href={base}
          className={`flex flex-col items-center gap-0.5 py-1 font-display text-[11px] font-bold ${
            isActive(base, true) ? 'text-[var(--fn-green-500)]' : 'text-[var(--text-muted)]'
          }`}
        >
          <Home className="h-5 w-5" />
          Início
        </Link>
        <Link
          href={`${base}/rankings`}
          className={`flex flex-col items-center gap-0.5 py-1 font-display text-[11px] font-bold ${
            isActive(`${base}/rankings`, false) ? 'text-[var(--fn-green-500)]' : 'text-[var(--text-muted)]'
          }`}
        >
          <Trophy className="h-5 w-5" />
          Rankings
        </Link>
        <div className="flex justify-center">
          <Link
            href={isManager ? `${base}/jogos/novo` : `${base}/jogos`}
            aria-label={isManager ? 'Novo Jogo ou Súmula' : 'Ver Jogos'}
            className="-mt-6 flex h-13 w-13 items-center justify-center rounded-2xl border-2 border-[var(--fn-green-600)] bg-[var(--fn-green-500)] text-white shadow-[0_4px_0_var(--fn-green-600)] active:translate-y-[2px]"
          >
            <Plus className="h-7 w-7" />
          </Link>
        </div>
        <Link
          href={`${base}/elenco`}
          className={`flex flex-col items-center gap-0.5 py-1 font-display text-[11px] font-bold ${
            isActive(`${base}/elenco`, false) ? 'text-[var(--fn-green-500)]' : 'text-[var(--text-muted)]'
          }`}
        >
          <Users className="h-5 w-5" />
          Elenco
        </Link>
        <Link
          href={`${base}/jogos`}
          className={`flex flex-col items-center gap-0.5 py-1 font-display text-[11px] font-bold ${
            isActive(`${base}/jogos`, false) ? 'text-[var(--fn-green-500)]' : 'text-[var(--text-muted)]'
          }`}
        >
          <CalendarDays className="h-5 w-5" />
          Jogos
        </Link>
      </nav>
    </div>
  );
}
