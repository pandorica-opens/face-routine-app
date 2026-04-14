import { describe, it, expect, vi, beforeEach } from 'vitest';

// ── Auth mock ────────────────────────────────────────────────────────
vi.mock('@/lib/auth', () => ({
  auth: {
    api: {
      getSession: vi.fn(),
    },
  },
}));

// ── DB mock ──────────────────────────────────────────────────────────
const mockOnConflictDoNothing = vi.fn().mockResolvedValue(undefined);
const mockValues = vi.fn().mockReturnValue({ onConflictDoNothing: mockOnConflictDoNothing });
const mockInsert = vi.fn().mockReturnValue({ values: mockValues });

const mockWhere = vi.fn();
const mockSelect = vi.fn();
const mockDelete = vi.fn();
const mockFrom = vi.fn();

vi.mock('@/lib/db', () => ({
  db: {
    insert: (table: unknown) => mockInsert(table),
    select: () => mockSelect(),
    delete: (table: unknown) => mockDelete(table),
    transaction: async (fn: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        insert: (table: unknown) => mockInsert(table),
        select: () => mockSelect(),
        delete: (table: unknown) => mockDelete(table),
      };
      return fn(tx);
    },
  },
}));

// ── next/headers mock ────────────────────────────────────────────────
vi.mock('next/headers', () => ({
  headers: vi.fn().mockResolvedValue(new Headers()),
}));

import { auth } from '@/lib/auth';

describe('submitLog server action', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset the chain mocks
    mockInsert.mockReturnValue({ values: mockValues });
    mockValues.mockReturnValue({ onConflictDoNothing: mockOnConflictDoNothing });
    mockOnConflictDoNothing.mockResolvedValue(undefined);
  });

  it('submitLog rejects unauthenticated requests', async () => {
    vi.mocked(auth.api.getSession).mockResolvedValue(null);

    const { submitLog } = await import('@/lib/actions/log');
    const result = await submitLog({
      symptoms: [{ id: '550e8400-e29b-41d4-a716-446655440000', condition: 'acne', severity: 5 }],
      triggers: [],
      loggedAt: new Date().toISOString(),
    });

    expect(result).toEqual({ success: false, error: 'Not authenticated' });
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it('submitLog rejects invalid input', async () => {
    vi.mocked(auth.api.getSession).mockResolvedValue({
      user: { id: 'user-123' },
      session: {},
    } as ReturnType<typeof auth.api.getSession> extends Promise<infer T> ? T : never);

    const { submitLog } = await import('@/lib/actions/log');
    // Missing symptoms (empty array violates min(1))
    const result = await submitLog({
      symptoms: [],
      triggers: [],
      loggedAt: new Date().toISOString(),
    });

    expect(result).toEqual(expect.objectContaining({ success: false }));
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it('submitLog inserts with onConflictDoNothing', async () => {
    vi.mocked(auth.api.getSession).mockResolvedValue({
      user: { id: 'user-123' },
      session: {},
    } as ReturnType<typeof auth.api.getSession> extends Promise<infer T> ? T : never);

    const { submitLog } = await import('@/lib/actions/log');
    const result = await submitLog({
      symptoms: [{ id: '550e8400-e29b-41d4-a716-446655440000', condition: 'acne', severity: 5 }],
      triggers: [
        {
          id: '660e8400-e29b-41d4-a716-446655440000',
          triggerType: 'food',
          triggerValue: 'dairy',
        },
      ],
      loggedAt: new Date().toISOString(),
    });

    expect(result).toEqual({ success: true });
    // insert should have been called (symptom + trigger = 2 inserts)
    expect(mockInsert).toHaveBeenCalledTimes(2);
    expect(mockOnConflictDoNothing).toHaveBeenCalledTimes(2);
  });
});

describe('editLog server action', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('editLog verifies ownership before update', async () => {
    // Auth returns user A
    vi.mocked(auth.api.getSession).mockResolvedValue({
      user: { id: 'user-a' },
      session: {},
    } as ReturnType<typeof auth.api.getSession> extends Promise<infer T> ? T : never);

    // Mock select to return empty (user A owns no logs for this date)
    const mockLimit = vi.fn().mockResolvedValue([]);
    const mockWhereChain = vi.fn().mockReturnValue({ limit: mockLimit });
    const mockFromChain = vi.fn().mockReturnValue({ where: mockWhereChain });
    mockSelect.mockReturnValue({ from: mockFromChain });

    const { editLog } = await import('@/lib/actions/log');
    const result = await editLog({
      logGroupDate: new Date().toISOString(),
      symptoms: [{ id: '550e8400-e29b-41d4-a716-446655440000', condition: 'acne', severity: 5 }],
      triggers: [],
      loggedAt: new Date().toISOString(),
    });

    expect(result).toEqual({ success: false, error: 'Not found' });
    // Insert should NOT have been called (no ownership)
    expect(mockInsert).not.toHaveBeenCalled();
  });
});

describe('deleteLog server action', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deleteLog verifies ownership before delete', async () => {
    // Auth returns user A
    vi.mocked(auth.api.getSession).mockResolvedValue({
      user: { id: 'user-a' },
      session: {},
    } as ReturnType<typeof auth.api.getSession> extends Promise<infer T> ? T : never);

    // Mock select to return empty (user A owns no logs for this date)
    const mockLimit = vi.fn().mockResolvedValue([]);
    const mockWhereChain = vi.fn().mockReturnValue({ limit: mockLimit });
    const mockFromChain = vi.fn().mockReturnValue({ where: mockWhereChain });
    mockSelect.mockReturnValue({ from: mockFromChain });

    const { deleteLog } = await import('@/lib/actions/log');
    const result = await deleteLog({
      logGroupDate: new Date().toISOString(),
    });

    expect(result).toEqual({ success: false, error: 'Not found' });
    // Delete should NOT have been called (no ownership)
    expect(mockDelete).not.toHaveBeenCalled();
  });
});
