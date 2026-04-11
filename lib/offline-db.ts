/**
 * IMPORTANT: This module uses window.indexedDB.
 * Import only in Client Components or inside useEffect.
 * Dynamic import: const { offlineDb } = await import('@/lib/offline-db');
 */
import Dexie, { type EntityTable } from 'dexie';

// ── Types ─────────────────────────────────────────────────────────

/**
 * Phase 1 offline scope: stores the last-fetched routine for offline reading.
 * Full offline logging (symptom logs, trigger logs, pending_sync outbox) ships in Phase 4.
 */
interface OfflineRoutine {
  id: string;        // matches server routine.id
  userId: string;
  data: unknown;     // serialized routine object + steps array
  fetchedAt: number; // Date.now() — used to determine staleness
}

// ── Database ──────────────────────────────────────────────────────

class GlowifyDB extends Dexie {
  routines!: EntityTable<OfflineRoutine, 'id'>;

  constructor() {
    super('glowify');

    /**
     * Version 1: Phase 1 — app shell + last routine cache
     * IMPORTANT: Never modify this version block. Phase 4 adds version 2 with
     * new stores: pending_sync, offline_symptom_log, offline_trigger_log.
     * Dexie schema versions are permanent and monotonically increasing.
     */
    this.version(1).stores({
      routines: 'id, userId, fetchedAt',
    });
  }
}

export const offlineDb = new GlowifyDB();

// ── Helpers ───────────────────────────────────────────────────────

/**
 * Save routine to IndexedDB after fetching from server.
 * Call this whenever the routine is successfully fetched.
 */
export async function cacheRoutineOffline(
  routineId: string,
  userId: string,
  data: unknown
): Promise<void> {
  await offlineDb.routines.put({
    id: routineId,
    userId,
    data,
    fetchedAt: Date.now(),
  });
}

/**
 * Read the most recently cached routine for a user.
 * Used as fallback when the app is offline.
 */
export async function getCachedRoutine(userId: string): Promise<OfflineRoutine | undefined> {
  return offlineDb.routines
    .where('userId')
    .equals(userId)
    .last();
}

/**
 * Request persistent storage from the browser.
 * Call once after user logs in. Best-effort — non-blocking.
 * Per D-15: does not block the UI if denied.
 */
export async function requestPersistentStorage(): Promise<void> {
  if (typeof navigator === 'undefined') return;
  if (!('storage' in navigator) || !('persist' in navigator.storage)) return;
  await navigator.storage.persist();
}
