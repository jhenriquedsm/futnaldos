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

import { addGuestMemberAction } from './teams';
import { castVoteAction } from './votes';

const TEAM_ID = '11111111-1111-4111-8111-111111111111';
const MATCH_ID = '22222222-2222-4222-8222-222222222222';
const GUEST_ID = '33333333-3333-4333-8333-333333333333';
const REGULAR_ID = '44444444-4444-4444-8444-444444444444';
const USER_ID = '55555555-5555-4555-8555-555555555555';

describe('addGuestMemberAction and castVoteAction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('addGuestMemberAction rejects names with fewer than 2 non-whitespace characters', async () => {
    const res = await addGuestMemberAction({
      teamId: TEAM_ID,
      guestName: '  a ',
      guestPosition: 'CORINGA',
    });

    expect(res.ok).toBe(false);
    expect(createClientMock).not.toHaveBeenCalled();
  });

  it('addGuestMemberAction returns the created guest member and revalidates match path when matchId is provided', async () => {
    createClientMock.mockResolvedValue({
      from: vi.fn((table: string) => {
        if (table === 'team_members') {
          return {
            insert: vi.fn().mockReturnValue({
              select: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: {
                    id: GUEST_ID,
                    team_id: TEAM_ID,
                    guest_name: 'Zé da Quadra',
                    guest_position: 'ATA',
                    guest_avatar_config: {
                      bg: '#FF9600',
                      skin: '#E0AC69',
                      hair: '#1E293B',
                      shirt: '#334155',
                      accessory: 'none',
                    },
                    joined_at: '2026-12-17T14:00:00Z',
                  },
                  error: null,
                }),
              }),
            }),
          };
        }
        throw new Error(`Unexpected table ${table}`);
      }),
    });

    const res = await addGuestMemberAction({
      teamId: TEAM_ID,
      guestName: '  Zé da Quadra  ',
      guestPosition: 'ATA',
      matchId: MATCH_ID,
    });

    expect(res.ok).toBe(true);
    expect(res.data?.member).toEqual({
      id: GUEST_ID,
      teamId: TEAM_ID,
      name: 'Zé da Quadra',
      position: 'ATA',
      avatar: {
        bg: '#FF9600',
        skin: '#E0AC69',
        hair: '#1E293B',
        shirt: '#334155',
        accessory: 'none',
      },
      joinedAt: '2026-12-17T14:00:00Z',
    });
    expect(revalidatePathMock).toHaveBeenCalledWith(`/t/${TEAM_ID}/elenco`);
    expect(revalidatePathMock).toHaveBeenCalledWith(`/t/${TEAM_ID}/jogos`);
    expect(revalidatePathMock).toHaveBeenCalledWith(`/t/${TEAM_ID}/jogos/${MATCH_ID}`);
  });

  it('castVoteAction rejects votes targeting a guest player without calling match_votes upsert', async () => {
    const upsertMock = vi.fn();
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: USER_ID } } }),
      },
      from: vi.fn((table: string) => {
        if (table === 'team_members') {
          return {
            select: vi.fn().mockReturnThis(),
            eq: vi.fn().mockReturnThis(),
            maybeSingle: vi.fn().mockResolvedValue({
              data: { id: GUEST_ID, is_guest: true },
              error: null,
            }),
          };
        }
        if (table === 'match_votes') {
          return { upsert: upsertMock };
        }
        throw new Error(`Unexpected table ${table}`);
      }),
    });

    const res = await castVoteAction({
      teamId: TEAM_ID,
      matchId: MATCH_ID,
      category: 'mvp',
      nomineeMemberId: GUEST_ID,
    });

    expect(res).toEqual({
      ok: false,
      error: 'Jogadores avulsos não concorrem à votação pós-jogo.',
    });
    expect(upsertMock).not.toHaveBeenCalled();
  });

  it('castVoteAction allows voting for a registered team member', async () => {
    const upsertMock = vi.fn().mockResolvedValue({ error: null });
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: USER_ID } } }),
      },
      from: vi.fn((table: string) => {
        if (table === 'team_members') {
          return {
            select: vi.fn().mockReturnThis(),
            eq: vi.fn().mockReturnThis(),
            maybeSingle: vi.fn().mockResolvedValue({
              data: { id: REGULAR_ID, is_guest: false },
              error: null,
            }),
          };
        }
        if (table === 'match_votes') {
          return { upsert: upsertMock };
        }
        throw new Error(`Unexpected table ${table}`);
      }),
    });

    const res = await castVoteAction({
      teamId: TEAM_ID,
      matchId: MATCH_ID,
      category: 'mvp',
      nomineeMemberId: REGULAR_ID,
    });

    expect(res).toEqual({ ok: true });
    expect(upsertMock).toHaveBeenCalledTimes(1);
    expect(revalidatePathMock).toHaveBeenCalledWith(`/t/${TEAM_ID}`);
    expect(revalidatePathMock).toHaveBeenCalledWith(`/t/${TEAM_ID}/jogos/${MATCH_ID}`);
  });
});
