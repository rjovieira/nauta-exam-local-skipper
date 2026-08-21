import AsyncStorage from '@react-native-async-storage/async-storage';

import { STORAGE_KEYS } from '@/services/keys';
import type { SubjectKey } from '@/data/subjects';
import type { ExamResult } from './examEngine';

/**
 * On-device store. Everything here is synchronous-feeling, offline-first and
 * never throws — the cloud mirror in `services/sync.ts` layers on top.
 */

const MAX_HISTORY = 200;

export type ThemePreference = 'system' | 'light' | 'dark';

export interface AppSettings {
  soundEnabled: boolean;
  hapticEnabled: boolean;
  /** Show the answer explanation immediately in study mode. */
  instantFeedback: boolean;
  /** Bias question selection toward items answered wrong before. */
  prioritiseWeakQuestions: boolean;
  /** Target number of questions per day for the streak. */
  dailyGoal: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  hapticEnabled: true,
  instantFeedback: true,
  prioritiseWeakQuestions: true,
  dailyGoal: 20,
};

export type ReportReason =
  | 'wrong_answer'
  | 'wrong_explanation'
  | 'ambiguous'
  | 'typo'
  | 'outdated'
  | 'other';

export interface QuestionReport {
  id: string;
  questionId: string;
  questionSubject: SubjectKey | string;
  /** Snapshot of the wording at report time, so edits stay traceable. */
  questionText: string;
  reason: ReportReason;
  comment: string;
  createdAt: string;
  status: 'pending' | 'synced' | 'failed';
  /** Error text from the last failed push, for the account screen. */
  lastError?: string;
}

export interface MasteryRecord {
  questionId: string;
  subject: SubjectKey | string;
  seen: number;
  correct: number;
  lastSeenAt: string;
  lastCorrect: boolean;
}

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch (error) {
    console.warn(`[storage] failed to read ${key}`, error);
    return fallback;
  }
}

async function writeJson(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`[storage] failed to write ${key}`, error);
  }
}

/* ------------------------------------------------------------------ history */

export async function getExamHistory(): Promise<ExamResult[]> {
  const history = await readJson<ExamResult[]>(STORAGE_KEYS.history, []);
  return history.sort((a, b) => b.date.localeCompare(a.date));
}

export async function saveExamResult(result: ExamResult): Promise<void> {
  const history = await getExamHistory();
  // Guard against a double-dispatch writing the same attempt twice.
  if (history.some((entry) => entry.id === result.id)) return;
  history.unshift(result);
  await writeJson(STORAGE_KEYS.history, history.slice(0, MAX_HISTORY));
}

/** Replaces the whole history — used when merging cloud results back in. */
export async function replaceExamHistory(results: ExamResult[]): Promise<void> {
  const sorted = [...results].sort((a, b) => b.date.localeCompare(a.date));
  await writeJson(STORAGE_KEYS.history, sorted.slice(0, MAX_HISTORY));
}

export async function clearHistory(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEYS.history).catch(() => {});
}

/* ----------------------------------------------------------------- settings */

export async function getSettings(): Promise<AppSettings> {
  const stored = await readJson<Partial<AppSettings>>(STORAGE_KEYS.settings, {});
  return { ...DEFAULT_SETTINGS, ...stored };
}

export async function saveSettings(partial: Partial<AppSettings>): Promise<AppSettings> {
  const next = { ...(await getSettings()), ...partial };
  await writeJson(STORAGE_KEYS.settings, next);
  return next;
}

/* ------------------------------------------------------------------ reports */

export async function getReports(): Promise<QuestionReport[]> {
  const reports = await readJson<QuestionReport[]>(STORAGE_KEYS.reportsQueue, []);
  return reports.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function addReport(
  report: Omit<QuestionReport, 'id' | 'createdAt' | 'status'>,
): Promise<QuestionReport> {
  const entry: QuestionReport = {
    ...report,
    id: `report-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    status: 'pending',
  };
  const reports = await getReports();
  reports.unshift(entry);
  await writeJson(STORAGE_KEYS.reportsQueue, reports.slice(0, 100));
  return entry;
}

export async function updateReport(id: string, patch: Partial<QuestionReport>): Promise<void> {
  const reports = await getReports();
  await writeJson(
    STORAGE_KEYS.reportsQueue,
    reports.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)),
  );
}

export async function clearSyncedReports(): Promise<void> {
  const reports = await getReports();
  await writeJson(
    STORAGE_KEYS.reportsQueue,
    reports.filter((entry) => entry.status !== 'synced'),
  );
}

/* ---------------------------------------------------------------- bookmarks */

export async function getBookmarks(): Promise<string[]> {
  return readJson<string[]>(STORAGE_KEYS.bookmarks, []);
}

export async function toggleBookmark(questionId: string): Promise<string[]> {
  const current = await getBookmarks();
  const next = current.includes(questionId)
    ? current.filter((id) => id !== questionId)
    : [questionId, ...current];
  await writeJson(STORAGE_KEYS.bookmarks, next);
  return next;
}

export async function setBookmarks(ids: string[]): Promise<void> {
  await writeJson(STORAGE_KEYS.bookmarks, Array.from(new Set(ids)));
}

/* ------------------------------------------------------------------ mastery */

export async function getMastery(): Promise<Record<string, MasteryRecord>> {
  return readJson<Record<string, MasteryRecord>>(STORAGE_KEYS.mastery, {});
}

/**
 * Folds one attempt into the per-question mastery table. This is what powers
 * the "repetir erradas" drill and weak-question weighting.
 */
export async function recordMastery(
  entries: { questionId: string; subject: SubjectKey | string; isCorrect: boolean }[],
): Promise<Record<string, MasteryRecord>> {
  const mastery = await getMastery();
  const now = new Date().toISOString();

  entries.forEach(({ questionId, subject, isCorrect }) => {
    const existing = mastery[questionId];
    mastery[questionId] = {
      questionId,
      subject,
      seen: (existing?.seen ?? 0) + 1,
      correct: (existing?.correct ?? 0) + (isCorrect ? 1 : 0),
      lastSeenAt: now,
      lastCorrect: isCorrect,
    };
  });

  await writeJson(STORAGE_KEYS.mastery, mastery);
  return mastery;
}

export async function clearMastery(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEYS.mastery).catch(() => {});
}

/** Wipes every local trace — used by "apagar dados" in the account screen. */
export async function clearAllLocalData(): Promise<void> {
  await AsyncStorage.multiRemove([
    STORAGE_KEYS.history,
    STORAGE_KEYS.reportsQueue,
    STORAGE_KEYS.bookmarks,
    STORAGE_KEYS.mastery,
    STORAGE_KEYS.syncedResults,
  ]).catch(() => {});
}
