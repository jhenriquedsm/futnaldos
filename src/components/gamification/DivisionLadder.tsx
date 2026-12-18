import { LEAGUES } from '@/lib/domain/xp';

export function DivisionLadder({ totalXp }: { totalXp: number }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
      {LEAGUES.map((league, idx) => {
        const unlocked = totalXp >= league.minXp;
        const isCurrent =
          totalXp >= league.minXp && (league.maxXp === null || totalXp <= league.maxXp);
        const isLast = idx === LEAGUES.length - 1;

        return (
          <div
            key={league.id}
            className={`min-w-0 rounded-2xl border-2 p-3 text-center font-display text-xs font-bold transition-transform ${
              isLast ? 'col-span-2 sm:col-span-1' : ''
            } ${
              isCurrent
                ? '-translate-y-0.5 border-[var(--fn-gold-500)] bg-[var(--fn-gold-100)] text-[var(--fn-gold-text)] shadow-[0_4px_0_var(--fn-gold-600)]'
                : unlocked
                ? 'border-[var(--fn-green-500)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                : 'border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-muted)] opacity-75'
            }`}
          >
            <div className="text-2xl">{league.icon}</div>
            <div className="mt-1 truncate text-sm">
              {league.label} {isCurrent ? '★' : ''}
            </div>
            <div className="mt-0.5 font-mono text-[10px] opacity-80">
              {league.maxXp ? `${league.minXp}–${league.maxXp}` : `${league.minXp}+`} XP
            </div>
          </div>
        );
      })}
    </div>
  );
}
