import { beforeEach, describe, expect, it, vi } from 'vitest';

const { createClientMock, revalidatePathMock } = vi.hoisted(() => ({
  createClientMock: vi.fn(),
  revalidatePathMock: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: createClientMock,
}));

vi.mock('next/cache', () => ({
  revalidatePath: revalidatePathMock,
}));

import { deleteMatchAction, saveSumulaAction } from './matches';

const TEAM_ID = '11111111-1111-4111-8111-111111111111';
const MATCH_ID = '22222222-2222-4222-8222-222222222222';
const MEMBER_ID = '33333333-3333-4333-8333-333333333333';
const USER_ID = '44444444-4444-4444-8444-444444444444';

describe('matches server actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('deleteMatchAction', () => {
    it('rejects invalid UUIDs without touching Supabase', async () => {
      const res = await deleteMatchAction({ teamId: 'not-a-uuid', matchId: MATCH_ID });
      expect(res.ok).toBe(false);
      expect(createClientMock).not.toHaveBeenCalled();
    });

    it('rejects unauthenticated users', async () => {
      createClientMock.mockResolvedValue({
        auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null } }) },
        from: vi.fn(),
      });

      const res = await deleteMatchAction({ teamId: TEAM_ID, matchId: MATCH_ID });
      expect(res).toEqual({ ok: false, error: 'Usuário não autenticado' });
    });

    it('rejects captains and regular players without deleting the match', async () => {
      const matchesDelete = vi.fn();
      createClientMock.mockResolvedValue({
        auth: {
          getUser: vi.fn().mockResolvedValue({ data: { user: { id: USER_ID } } }),
        },
        from: vi.fn((table: string) => {
          if (table === 'team_members') {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn().mockReturnThis(),
              is: vi.fn().mockReturnThis(),
              maybeSingle: vi.fn().mockResolvedValue({
                data: { id: MEMBER_ID, role: 'captain' },
                error: null,
              }),
            };
          }
          if (table === 'matches') {
            return { delete: matchesDelete };
          }
          throw new Error(`Unexpected table ${table}`);
        }),
      });

      const res = await deleteMatchAction({ teamId: TEAM_ID, matchId: MATCH_ID });

      expect(res).toEqual({ ok: false, error: 'Apenas Admins podem excluir partidas' });
      expect(matchesDelete).not.toHaveBeenCalled();
      expect(revalidatePathMock).not.toHaveBeenCalled();
    });

    it('returns an error when the match does not exist or belongs to another team', async () => {
      createClientMock.mockResolvedValue({
        auth: {
          getUser: vi.fn().mockResolvedValue({ data: { user: { id: USER_ID } } }),
        },
        from: vi.fn((table: string) => {
          if (table === 'team_members') {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn().mockReturnThis(),
              is: vi.fn().mockReturnThis(),
              maybeSingle: vi.fn().mockResolvedValue({
                data: { id: MEMBER_ID, role: 'admin' },
                error: null,
              }),
            };
          }
          if (table === 'matches') {
            return {
              delete: vi.fn().mockReturnThis(),
              eq: vi.fn().mockReturnThis(),
              select: vi.fn().mockReturnThis(),
              maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
            };
          }
          throw new Error(`Unexpected table ${table}`);
        }),
      });

      const res = await deleteMatchAction({ teamId: TEAM_ID, matchId: MATCH_ID });
      expect(res).toEqual({
        ok: false,
        error: 'Partida não encontrada ou já excluída',
      });
    });

    it('deletes the match for an active admin and revalidates team routes', async () => {
      const matchEqCalls: Array<[string, string]> = [];
      createClientMock.mockResolvedValue({
        auth: {
          getUser: vi.fn().mockResolvedValue({ data: { user: { id: USER_ID } } }),
        },
        from: vi.fn((table: string) => {
          if (table === 'team_members') {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn().mockReturnThis(),
              is: vi.fn().mockReturnThis(),
              maybeSingle: vi.fn().mockResolvedValue({
                data: { id: MEMBER_ID, role: 'admin' },
                error: null,
              }),
            };
          }
          if (table === 'matches') {
            const chain = {
              delete: vi.fn().mockReturnThis(),
              eq: vi.fn((col: string, val: string) => {
                matchEqCalls.push([col, val]);
                return chain;
              }),
              select: vi.fn().mockReturnThis(),
              maybeSingle: vi.fn().mockResolvedValue({
                data: { id: MATCH_ID },
                error: null,
              }),
            };
            return chain;
          }
          throw new Error(`Unexpected table ${table}`);
        }),
      });

      const res = await deleteMatchAction({ teamId: TEAM_ID, matchId: MATCH_ID });

      expect(res).toEqual({ ok: true });
      expect(matchEqCalls).toEqual([
        ['id', MATCH_ID],
        ['team_id', TEAM_ID],
      ]);
      expect(revalidatePathMock).toHaveBeenCalledWith(`/t/${TEAM_ID}`);
      expect(revalidatePathMock).toHaveBeenCalledWith(`/t/${TEAM_ID}/jogos`);
      expect(revalidatePathMock).toHaveBeenCalledWith(`/t/${TEAM_ID}/rankings`);
      expect(revalidatePathMock).toHaveBeenCalledWith(`/t/${TEAM_ID}/elenco`);
    });
  });

  describe('saveSumulaAction voting_status preservation', () => {
    function setupSaveSumulaMock(currentVotingStatus: 'closed' | 'open' | 'finished') {
      const updatePayloads: Array<Record<string, unknown>> = [];
      createClientMock.mockResolvedValue({
        from: vi.fn((table: string) => {
          if (table === 'matches') {
            return {
              select: vi.fn().mockReturnThis(),
              update: vi.fn((payload: Record<string, unknown>) => {
                updatePayloads.push(payload);
                return {
                  eq: vi.fn().mockReturnValue({
                    eq: vi.fn().mockResolvedValue({ error: null }),
                  }),
                };
              }),
              eq: vi.fn().mockReturnThis(),
              maybeSingle: vi.fn().mockResolvedValue({
                data: { voting_status: currentVotingStatus },
                error: null,
              }),
            };
          }
          if (table === 'match_player_stats') {
            return {
              delete: vi.fn().mockReturnValue({
                eq: vi.fn().mockResolvedValue({ error: null }),
              }),
              insert: vi.fn().mockResolvedValue({ error: null }),
            };
          }
          throw new Error(`Unexpected table ${table}`);
        }),
      });
      return { updatePayloads };
    }

    const baseInput = {
      teamId: TEAM_ID,
      matchId: MATCH_ID,
      mode: 'racha' as const,
      teamAName: 'Coletes',
      teamBName: 'Sem Colete',
      manualOpponentGoals: 0,
      stats: [
        {
          memberId: MEMBER_ID,
          side: 'A' as const,
          goals: 2,
          assists: 1,
          ownGoals: 0,
          saves: 0,
          cleanSheet: false,
        },
      ],
    };

    it('preserves voting_status="finished" when editing a completed match with openVoting=false', async () => {
      const { updatePayloads } = setupSaveSumulaMock('finished');

      const res = await saveSumulaAction({ ...baseInput, openVoting: false });

      expect(res).toEqual({ ok: true });
      expect(updatePayloads[0]?.voting_status).toBe('finished');
    });

    it('reopens voting to "open" when openVoting=true even if previously finished', async () => {
      const { updatePayloads } = setupSaveSumulaMock('finished');

      const res = await saveSumulaAction({ ...baseInput, openVoting: true });

      expect(res).toEqual({ ok: true });
      expect(updatePayloads[0]?.voting_status).toBe('open');
    });
  });
});
