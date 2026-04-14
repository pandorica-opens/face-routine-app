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

/**
 * Phase 2 offline scope: stores completed quiz answers locally.
 * Prevents re-prompting the quiz if the network call fails after completion.
 */
interface OfflineQuizAnswers {
  userId: string;
  answers: unknown;
  completedAt: number; // Date.now()
}

/**
 * Phase 4 offline scope: pending sync outbox for symptom and trigger logs.
 * Entries are written offline and flushed to the server when network is available.
 */
export interface PendingSyncLog {
  id: string;                    // crypto.randomUUID() — matches server symptomLog.id / triggerLog.id
  type: 'symptom' | 'trigger';
  userId: string;
  payload: Record<string, unknown>;
  synced: boolean;               // false = pending sync, true = confirmed synced
  createdAt: number;             // Date.now()
}

// ── Database ──────────────────────────────────────────────────────

class GlowifyDB extends Dexie {
  routines!: EntityTable<OfflineRoutine, 'id'>;
  quizAnswers!: EntityTable<OfflineQuizAnswers, 'userId'>;
  pendingSyncLogs!: EntityTable<PendingSyncLog, 'id'>;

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

    /**
     * Version 2: Phase 2 — quiz answers offline persistence (QUIZ-09)
     * Stores completed quiz answers locally so the quiz is never re-prompted.
     */
    this.version(2).stores({
      routines: 'id, userId, fetchedAt',
      quizAnswers: 'userId, completedAt',
    });

    /**
     * Version 3: Phase 4 — symptom/trigger log sync outbox (LOG-09)
     * All existing stores must be redeclared. pendingSyncLogs enables offline logging.
     * IMPORTANT: Never modify v1 or v2 blocks. Only add new versions.
     */
    this.version(3).stores({
      routines: 'id, userId, fetchedAt',
      quizAnswers: 'userId, completedAt',
      pendingSyncLogs: 'id, userId, synced, createdAt',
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

/**
 * Save quiz answers to IndexedDB after the user completes the quiz.
 * Prevents re-prompting the quiz if the server call fails or user goes offline.
 */
export async function saveQuizAnswersOffline(
  userId: string,
  answers: unknown
): Promise<void> {
  await offlineDb.quizAnswers.put({
    userId,
    answers,
    completedAt: Date.now(),
  });
}

/**
 * Read locally cached quiz answers for a user.
 * Used to skip the quiz if already completed offline.
 */
export async function getQuizAnswersOffline(
  userId: string
): Promise<OfflineQuizAnswers | undefined> {
  return offlineDb.quizAnswers.get(userId);
}
