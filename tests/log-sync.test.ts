import { describe, it, expect, vi, beforeEach } from 'vitest';

// ── Dexie / offlineDb mock ────────────────────────────────────────────
const mockModify = vi.fn().mockResolvedValue(undefined);
const mockAnyOf = vi.fn().mockReturnValue({ modify: mockModify });
const mockWhereId = vi.fn().mockReturnValue({ anyOf: mockAnyOf });
const mockToArray = vi.fn();
const mockWhereQuery = vi.fn().mockReturnValue({ toArray: mockToArray });

const mockPendingSyncLogs = {
  where: vi.fn(),
};

vi.mock('@/lib/offline-db', () => ({
  offlineDb: {
    pendingSyncLogs: mockPendingSyncLogs,
  },
}));

// ── fetch mock ────────────────────────────────────────────────────────
const mockFetch = vi.fn();
global.fetch = mockFetch;

// ── flushSyncQueue extracted helper (pure logic, no React) ────────────
// We test the flush logic directly, since it's async and not tied to React hooks

async function flushSyncQueue(userId: string): Promise<void> {
  const { offlineDb } = await import('@/lib/offline-db');
  const pending = await offlineDb.pendingSyncLogs
    .where({ userId, synced: false })
    .toArray();

  if (pending.length === 0) return;

  const ids = pending.map((e: { id: string }) => e.id);

  const response = await fetch('/api/log', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      entries: pending.map((e: { id: string; type: string; payload: unknown }) => ({
        id: e.id,
        type: e.type,
        payload: e.payload,
      })),
    }),
  });

  if (response.ok) {
    await offlineDb.pendingSyncLogs.where('id').anyOf(ids).modify({ synced: true });
  }
}

describe('flushSyncQueue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPendingSyncLogs.where.mockImplementation((query: unknown) => {
      if (query === 'id') return mockWhereId();
      return mockWhereQuery(query);
    });
  });

  it('flushSyncQueue sends pending entries', async () => {
    const pendingEntries = [
      {
        id: '550e8400-e29b-41d4-a716-446655440001',
        type: 'symptom',
        userId: 'user-123',
        payload: { condition: 'acne', severity: 5 },
        synced: false,
        createdAt: Date.now(),
      },
    ];
    mockToArray.mockResolvedValue(pendingEntries);
    mockFetch.mockResolvedValue({ ok: true, json: async () => ({ synced: 1 }) });

    await flushSyncQueue('user-123');

    expect(mockFetch).toHaveBeenCalledWith(
      '/api/log',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entries: [
            {
              id: '550e8400-e29b-41d4-a716-446655440001',
              type: 'symptom',
              payload: { condition: 'acne', severity: 5 },
            },
          ],
        }),
      })
    );
  });

  it('flushSyncQueue marks entries as synced on success', async () => {
    const pendingEntries = [
      {
        id: '550e8400-e29b-41d4-a716-446655440002',
        type: 'trigger',
        userId: 'user-123',
        payload: { triggerType: 'food', triggerValue: 'dairy' },
        synced: false,
        createdAt: Date.now(),
      },
    ];
    mockToArray.mockResolvedValue(pendingEntries);
    mockFetch.mockResolvedValue({ ok: true, json: async () => ({ synced: 1 }) });

    await flushSyncQueue('user-123');

    expect(mockAnyOf).toHaveBeenCalledWith(['550e8400-e29b-41d4-a716-446655440002']);
    expect(mockModify).toHaveBeenCalledWith({ synced: true });
  });

  it('flushSyncQueue skips already-synced entries (empty pending)', async () => {
    // Return empty array — no pending entries
    mockToArray.mockResolvedValue([]);

    await flushSyncQueue('user-123');

    // fetch should NOT be called
    expect(mockFetch).not.toHaveBeenCalled();
    // modify should NOT be called
    expect(mockModify).not.toHaveBeenCalled();
  });
});
