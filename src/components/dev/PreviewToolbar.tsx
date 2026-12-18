'use client';

import Link from 'next/link';
import { useTheme } from '@/components/ui/ThemeProvider';
import { PREVIEW_SCREENS, type PreviewScreenId } from '@/lib/dev/preview-fixtures';

interface PreviewToolbarProps {
  activeScreen: PreviewScreenId;
}

export function PreviewToolbar({ activeScreen }: PreviewToolbarProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="sticky top-0 z-[200] flex items-center gap-2 overflow-x-auto border-b border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-200">
      <span className="shrink-0 font-mono font-bold text-emerald-400">DEV PREVIEW</span>
      <div className="flex items-center gap-1">
        {PREVIEW_SCREENS.map((screen) => (
          <Link
            key={screen}
            href={`/dev/preview/${screen}`}
            className={`shrink-0 rounded-md px-2 py-0.5 font-mono font-bold ${
              activeScreen === screen
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {screen}
          </Link>
        ))}
      </div>
      <button
        type="button"
        onClick={toggleTheme}
        className="ml-auto shrink-0 rounded-md bg-slate-800 px-2 py-0.5 font-mono font-bold text-amber-300 hover:bg-slate-700"
      >
        {theme === 'dark' ? '🌙 Dark' : '☀️ Light'}
      </button>
    </div>
  );
}
