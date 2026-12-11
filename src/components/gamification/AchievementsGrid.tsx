import type { AchievementStatus } from '@/lib/domain/player-card';

export function AchievementsGrid({ achievements }: { achievements: AchievementStatus[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {achievements.map((ach) => (
        <div
          key={ach.key}
          className={`flex flex-col items-center rounded-2xl border-2 p-4 text-center ${
            ach.unlocked
              ? 'fn-card fn-card-interactive'
              : 'border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] opacity-70 grayscale'
          }`}
        >
          <div
            className={`mb-2 flex h-14 w-14 items-center justify-center rounded-2xl border-2 text-3xl ${
              ach.unlocked
                ? 'border-[var(--fn-gold-500)] bg-[var(--fn-gold-100)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
            }`}
          >
            {ach.icon}
          </div>
          <h4 className="font-display text-base font-bold">{ach.title}</h4>
          <p className="mt-1 text-xs font-bold text-[var(--text-secondary)]">
            {ach.description}
          </p>
          <span
            className={`fn-badge mt-3 ${
              ach.unlocked ? 'fn-badge-gold' : 'fn-badge-neutral'
            }`}
          >
            {ach.unlocked ? `✓ ${ach.progressLabel}` : ach.progressLabel}
          </span>
        </div>
      ))}
    </div>
  );
}
