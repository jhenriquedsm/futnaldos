import { describe, expect, it } from 'vitest';
import { calculateMatchScoreFromStats, drawBalancedTeams } from './team-draw';

describe('balanced team draw & sumula score calculator', () => {
  it('separates goalkeepers onto opposite teams and keeps odd squad sizes within 1 player', () => {
    const players = [
      { memberId: 'gk1', name: 'Léo', position: 'GOL' as const, overall: 88 },
      { memberId: 'gk2', name: 'Marcos', position: 'GOL' as const, overall: 78 },
      { memberId: 'p1', name: 'Vitinho', position: 'ATA' as const, overall: 92 },
      { memberId: 'p2', name: 'Dudu', position: 'MEI' as const, overall: 85 },
      { memberId: 'p3', name: 'Juninho', position: 'MEI' as const, overall: 81 },
      { memberId: 'p4', name: 'Rafa', position: 'ZAG' as const, overall: 77 },
      { memberId: 'p5', name: 'Cauã', position: 'ATA' as const, overall: 71 },
    ];

    const draw = drawBalancedTeams(players, { jitter: 0 });
    expect(Math.abs(draw.teamA.length - draw.teamB.length)).toBe(1);
    expect(draw.teamA.filter((p) => p.position === 'GOL')).toHaveLength(1);
    expect(draw.teamB.filter((p) => p.position === 'GOL')).toHaveLength(1);
    expect(Math.abs(draw.avgA - draw.avgB)).toBeLessThanOrEqual(5);
  });

  it('computes racha scoreboard automatically including own goals credited to the opponent side', () => {
    const score = calculateMatchScoreFromStats('racha', [
      { side: 'A', goals: 2, own_goals: 1 },
      { side: 'A', goals: 1, own_goals: 0 },
      { side: 'B', goals: 2, own_goals: 0 },
    ]);
    expect(score).toEqual({ scoreA: 3, scoreB: 3 });
  });

  it('computes adversario scoreboard combining team goals with manual opponent score plus own goals', () => {
    const score = calculateMatchScoreFromStats(
      'adversario',
      [
        { side: 'A', goals: 3, own_goals: 1 },
        { side: 'A', goals: 1, own_goals: 0 },
      ],
      2
    );
    expect(score).toEqual({ scoreA: 4, scoreB: 3 });
  });
});
