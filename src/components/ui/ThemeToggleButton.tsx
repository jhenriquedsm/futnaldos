'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/components/ui/ThemeProvider';

interface ThemeToggleButtonProps {
  compact?: boolean;
  className?: string;
}

export function ThemeToggleButton({
  compact = false,
  className = '',
}: ThemeToggleButtonProps) {
  const { theme, toggleTheme } = useTheme();

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label="Alternar tema"
        title={theme === 'dark' ? 'Mudar para Dia de Jogo' : 'Mudar para Estádio Noturno'}
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] ${className}`}
      >
        {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Alternar tema"
      className={`fn-btn fn-btn-outline fn-btn-sm ${className}`}
      title="Alternar tema"
    >
      {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
      <span>{theme === 'dark' ? 'Noturno' : 'Dia de Jogo'}</span>
    </button>
  );
}
