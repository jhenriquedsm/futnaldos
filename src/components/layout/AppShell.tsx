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

  const renderBottomTab = (item: (typeof navItems)[number]) => {
    const Icon = item.icon;
    const active = isActive(item.href, item.exact);
    return (
      <Link
        key={item.href}
        href={item.href}
        className={`flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl py-1 font-display text-[11px] font-bold transition-colors ${
          active ? 'text-[var(--fn-green-500)]' : 'text-[var(--text-muted)]'
        }`}
      >
        <Icon className="h-5 w-5 shrink-0" />
        <span className="truncate">{item.label}</span>
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* DESKTOP SIDEBAR */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-68 flex-col border-r-2 border-[var(--border-default)] bg-[var(--bg-surface)] p-4 lg:flex">
        <div className="mb-4 flex items-center gap-3 border-b-2 border-[var(--border-default)] pb-4">
          <CrestSVG config={currentTeam.crest_config} size={44} />
          <div className="min-w-0 flex-1">
            <div className="truncate font-display text-lg font-bold leading-tight">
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
                <Icon className="h-5 w-5 shrink-0" />
                <span className="truncate">{item.label}</span>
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
            <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
              <span className="font-display text-sm">🔥 {myStreak} seg.</span>
              <span className="fn-badge fn-badge-gold text-[10px]">NV {myLevel}</span>
            </div>
            <div className="xp-track mt-2 !h-3">
              <div className="xp-fill" style={{ width: `${xpPct}%` }} />
            </div>
            <div className="mt-1 text-[11px] font-extrabold text-[var(--text-secondary)]">
              {myXpIntoLevel} / {myXpForNextLevel} XP ·{' '}
              {myStreak >= 3 ? '+20% Bônus ON' : 'Jogue 3x p/ bônus'}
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
              className="fn-btn fn-btn-outline fn-btn-sm shrink-0"
              title="Meu Perfil"
              aria-label="Meu Perfil"
            >
              <UserCircle2 className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </aside>

      {/* MOBILE TOP HEADER */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b-2 border-[var(--border-default)] bg-[var(--bg-surface)]/95 px-3 py-2 backdrop-blur-md lg:hidden">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <CrestSVG config={currentTeam.crest_config} size={32} />
          <select
            aria-label="Trocar de time"
            value={currentTeam.id}
            onChange={(e) => {
              if (e.target.value === '__all__') router.push('/times');
              else router.push(`/t/${e.target.value}`);
            }}
            className="min-w-0 flex-1 max-w-[180px] truncate rounded-xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)] px-2 py-1 font-display text-base sm:text-sm font-bold text-[var(--text-primary)]"
          >
            {userTeams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
            <option value="__all__">+ Todos os Times</option>
          </select>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="fn-badge fn-badge-gold tabular !px-2 !py-1 !text-[11px]">
            🔥 {myStreak}
          </span>
          <span className="fn-badge fn-badge-green tabular !px-2 !py-1 !text-[11px]">
            NV {myLevel}
          </span>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Alternar tema"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)]"
          >
            {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          <Link
            href="/perfil"
            aria-label="Perfil"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)]"
          >
            <UserCircle2 className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {/* MAIN WORKSPACE */}
      <div className="lg:pl-68">
        <main className="mx-auto w-full max-w-5xl min-w-0 px-3.5 pb-28 pt-4 sm:px-6 lg:px-8 lg:pb-14 lg:pt-8">
          {children}
        </main>
      </div>

      {/* MOBILE BOTTOM TAB BAR */}
      <nav
        aria-label="Navegação principal"
        className={`fixed inset-x-0 bottom-0 z-40 grid ${
          isManager ? 'grid-cols-5' : 'grid-cols-4'
        } items-end border-t-2 border-[var(--border-default)] bg-[var(--bg-surface)]/95 px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden`}
      >
        {renderBottomTab(navItems[0])}
        {renderBottomTab(navItems[1])}
        {isManager && (
          <div className="flex flex-col items-center justify-end">
            <Link
              href={`${base}/jogos/novo`}
              aria-label="Novo Jogo ou Súmula"
              className="-mt-5 flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[var(--fn-green-600)] bg-[var(--fn-green-500)] text-white shadow-[0_4px_0_var(--fn-green-600)] active:translate-y-[2px]"
            >
              <Plus className="h-6 w-6" />
            </Link>
            <span className="mt-0.5 font-display text-[10px] font-bold text-[var(--fn-green-text)]">
              Novo
            </span>
          </div>
        )}
        {renderBottomTab(navItems[2])}
        {renderBottomTab(navItems[3])}
      </nav>
    </div>
  );
}
