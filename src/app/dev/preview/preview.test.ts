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
    expect(
      data.stats.filter(
        (s) => s.match_id === data.completedMatch.id && s.goals > 0
      ).length
    ).toBeGreaterThanOrEqual(6);
  });
});
