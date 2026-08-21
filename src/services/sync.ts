import { supabase } from '@/lib/supabase';
import type { Profile } from '@/contexts/AuthContext';
import type { ExamResult } from '@/utils/examEngine';
import type { MasteryRecord } from '@/utils/storage';
import {
  getBookmarks,
  getExamHistory,
  getMastery,
  getReports,
  replaceExamHistory,
  setBookmarks,
  updateReport,
} from '@/utils/storage';
import * as cloud from './cloud';

/**
 * Reconciliation between the device and the account.
 *
 * The device is always the source of truth for *new* data; the cloud is the
 * union of every device. Merges are by id, so replaying a sync is harmless.
 */

export interface SyncOutcome {
  pushed: number;
  pulled: number;
  reportsFlushed: number;
  error: string | null;
}

const EMPTY: SyncOutcome = { pushed: 0, pulled: 0, reportsFlushed: 0, error: null };

function mergeHistory(local: ExamResult[], remote: ExamResult[]): ExamResult[] {
  const byId = new Map<string, ExamResult>();
  // Remote first so a local entry with the same id wins (it may be fresher).
  remote.forEach((entry) => byId.set(entry.id, entry));
  local.forEach((entry) => byId.set(entry.id, entry));
  return Array.from(byId.values()).sort((a, b) => b.date.localeCompare(a.date));
}

function mergeMastery(
  local: Record<string, MasteryRecord>,
  remote: Record<string, MasteryRecord>,
): Record<string, MasteryRecord> {
  const merged: Record<string, MasteryRecord> = { ...remote };
  Object.entries(local).forEach(([questionId, record]) => {
    const existing = merged[questionId];
    if (!existing) {
      merged[questionId] = record;
      return;
    }
    // Counters are cumulative per device, so the larger tally is the union.
    merged[questionId] = {
      ...record,
      seen: Math.max(existing.seen, record.seen),
      correct: Math.max(existing.correct, record.correct),
      lastSeenAt:
        existing.lastSeenAt > record.lastSeenAt ? existing.lastSeenAt : record.lastSeenAt,
      lastCorrect:
        existing.lastSeenAt > record.lastSeenAt ? existing.lastCorrect : record.lastCorrect,
    };
  });
  return merged;
}

/** Pushes any report still sitting in the local queue. */
export async function flushReports(userId: string | null): Promise<number> {
  if (!supabase) return 0;
  const pending = (await getReports()).filter((report) => report.status !== 'synced');
  let flushed = 0;

  for (const report of pending) {
    try {
      await cloud.pushReport(report, userId);
      await updateReport(report.id, { status: 'synced', lastError: undefined });
      flushed += 1;
    } catch (error) {
      await updateReport(report.id, {
        status: 'failed',
        lastError: error instanceof Error ? error.message : 'Erro desconhecido',
      });
    }
  }
  return flushed;
}

/**
 * Full two-way reconciliation. Safe to call on every app focus — it is a
 * no-op without a configured cloud or a signed-in user.
 */
export async function syncAll(userId: string | null): Promise<SyncOutcome> {
  if (!supabase || !userId) return EMPTY;

  try {
    const [localHistory, remoteHistory] = await Promise.all([
      getExamHistory(),
      cloud.fetchResults(userId),
    ]);

    const remoteIds = new Set(remoteHistory.map((entry) => entry.id));
    const toPush = localHistory.filter((entry) => !remoteIds.has(entry.id));
    if (toPush.length > 0) {
      await cloud.pushResults(toPush, userId);
    }

    const merged = mergeHistory(localHistory, remoteHistory);
    await replaceExamHistory(merged);

    const [localBookmarks, remoteBookmarks] = await Promise.all([
      getBookmarks(),
      cloud.fetchBookmarks(userId),
    ]);
    const unionBookmarks = Array.from(new Set([...localBookmarks, ...remoteBookmarks]));
    await setBookmarks(unionBookmarks);
    await cloud.pushBookmarks(unionBookmarks, userId);

    const [localMastery, remoteMastery] = await Promise.all([
      getMastery(),
      cloud.fetchMastery(userId),
    ]);
    const mergedMastery = mergeMastery(localMastery, remoteMastery);
    await cloud.pushMastery(mergedMastery, userId);

    const reportsFlushed = await flushReports(userId);

    return {
      pushed: toPush.length,
      pulled: merged.length - localHistory.length,
      reportsFlushed,
      error: null,
    };
  } catch (error) {
    return {
      ...EMPTY,
      error: error instanceof Error ? error.message : 'Falha de sincronização',
    };
  }
}

/**
 * Called once per sign-in. Adopts everything already on the device into the
 * freshly authenticated account, then pulls anything the account already had.
 */
export async function syncOnSignIn(userId: string, profile: Profile): Promise<SyncOutcome> {
  if (!supabase) return EMPTY;
  await cloud.upsertProfile(profile).catch(() => {
    // A missing profile row degrades display only; sync still works.
  });
  return syncAll(userId);
}

/** Mirrors a single freshly finished attempt without a full reconciliation. */
export async function pushResult(result: ExamResult, userId: string | null): Promise<void> {
  if (!supabase || !userId) return;
  await cloud.pushResults([result], userId).catch(() => {
    // Left in local history; the next syncAll picks it up.
  });
}
