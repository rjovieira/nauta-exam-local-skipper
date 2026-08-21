import { SUBJECTS, SUBJECT_KEYS, SubjectKey, OVERALL_MIN_PASS } from '@/data/subjects';
import type { ExamResult } from './examEngine';
import type { MasteryRecord } from './storage';

/**
 * Derives everything the progress screen shows from raw history + mastery.
 * Pure and synchronous so screens can recompute it inside a `useMemo`.
 */

export interface TrendPoint {
  date: string;
  percentage: number;
  passed: boolean;
  mode: ExamResult['mode'];
}

export interface SubjectProgress {
  key: SubjectKey;
  name: string;
  /** Rolling accuracy across all attempts that included this subject. */
  accuracy: number;
  minPass: number;
  answered: number;
  correct: number;
  /** Accuracy change between the first and last third of attempts. */
  delta: number;
  meetsMinimum: boolean;
}

export interface StreakInfo {
  current: number;
  longest: number;
  /** Last 28 days, oldest first: questions answered per day. */
  daily: { date: string; count: number }[];
  activeToday: boolean;
}

export interface ProgressSummary {
  totalAttempts: number;
  totalQuestions: number;
  bestScore: number;
  averageScore: number;
  /** Average across the three most recent attempts. */
  recentAverage: number;
  passRate: number;
  averageDuration: number;
  trend: TrendPoint[];
  /** Percentage-point change between the older and recent halves. */
  momentum: number;
  subjects: SubjectProgress[];
  weakest: SubjectProgress | null;
  strongest: SubjectProgress | null;
  streak: StreakInfo;
  /** 0–100 estimate of readiness for the real exam. */
  readiness: number;
  readinessLabel: string;
  /** Questions answered wrong at least once and not since recovered. */
  weakQuestionIds: string[];
  masteredCount: number;
  seenCount: number;
}

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function dayKey(iso: string): string {
  return iso.slice(0, 10);
}

function buildStreak(history: ExamResult[]): StreakInfo {
  const counts = new Map<string, number>();
  history.forEach((entry) => {
    const key = dayKey(entry.date);
    counts.set(key, (counts.get(key) ?? 0) + entry.totalQuestions);
  });

  const daily: { date: string; count: number }[] = [];
  const today = new Date();
  for (let offset = 27; offset >= 0; offset -= 1) {
    const day = new Date(today);
    day.setDate(today.getDate() - offset);
    const key = day.toISOString().slice(0, 10);
    daily.push({ date: key, count: counts.get(key) ?? 0 });
  }

  // Walk backwards from today; yesterday still counts so an unfinished
  // today does not visually break an active streak.
  let current = 0;
  for (let i = daily.length - 1; i >= 0; i -= 1) {
    if (daily[i].count > 0) {
      current += 1;
    } else if (i !== daily.length - 1) {
      break;
    }
  }

  let longest = 0;
  let running = 0;
  daily.forEach(({ count }) => {
    running = count > 0 ? running + 1 : 0;
    longest = Math.max(longest, running);
  });

  return {
    current,
    longest: Math.max(longest, current),
    daily,
    activeToday: (counts.get(dayKey(new Date().toISOString())) ?? 0) > 0,
  };
}

function buildSubjectProgress(history: ExamResult[]): SubjectProgress[] {
  return SUBJECT_KEYS.map((key) => {
    const withSubject = history.filter((entry) => entry.subjectResults?.[key]);
    const answered = withSubject.reduce(
      (sum, entry) => sum + (entry.subjectResults[key]?.total ?? 0),
      0,
    );
    const correct = withSubject.reduce(
      (sum, entry) => sum + (entry.subjectResults[key]?.correct ?? 0),
      0,
    );
    const accuracy = answered > 0 ? Math.round((correct / answered) * 100) : 0;

    // History is newest-first; compare the oldest third to the newest third.
    const third = Math.max(1, Math.floor(withSubject.length / 3));
    const recent = withSubject.slice(0, third);
    const older = withSubject.slice(-third);
    const delta =
      withSubject.length >= 3
        ? Math.round(
            average(recent.map((e) => e.subjectResults[key]?.percentage ?? 0)) -
              average(older.map((e) => e.subjectResults[key]?.percentage ?? 0)),
          )
        : 0;

    return {
      key,
      name: SUBJECTS[key].name,
      accuracy,
      minPass: SUBJECTS[key].minPass,
      answered,
      correct,
      delta,
      meetsMinimum: answered > 0 && accuracy >= SUBJECTS[key].minPass,
    };
  });
}

/**
 * Readiness blends recent overall accuracy, per-subject minimums (the real
 * exam's binding constraint) and how much of the bank has been covered.
 */
function computeReadiness(
  recentAverage: number,
  subjects: SubjectProgress[],
  seenCount: number,
  bankSize: number,
): { score: number; label: string } {
  const rated = subjects.filter((subject) => subject.answered > 0);
  if (rated.length === 0) return { score: 0, label: 'Sem dados' };

  const minimumsMet = rated.filter((subject) => subject.meetsMinimum).length / rated.length;
  const coverage = bankSize > 0 ? Math.min(1, seenCount / bankSize) : 0;

  const score = Math.round(
    Math.min(100, recentAverage * 0.5 + minimumsMet * 100 * 0.3 + coverage * 100 * 0.2),
  );

  const label =
    score >= 80
      ? 'Pronto para o exame'
      : score >= 60
        ? 'Quase lá'
        : score >= 35
          ? 'A progredir'
          : 'A começar';

  return { score, label };
}

export function buildProgressSummary(
  history: ExamResult[],
  mastery: Record<string, MasteryRecord>,
  bankSize: number,
): ProgressSummary {
  const sorted = [...history].sort((a, b) => b.date.localeCompare(a.date));
  const scores = sorted.map((entry) => entry.percentage);

  const trend: TrendPoint[] = [...sorted]
    .reverse()
    .slice(-30)
    .map((entry) => ({
      date: entry.date,
      percentage: entry.percentage,
      passed: entry.passed,
      mode: entry.mode,
    }));

  const half = Math.floor(sorted.length / 2);
  const momentum =
    sorted.length >= 4
      ? Math.round(average(scores.slice(0, half)) - average(scores.slice(half)))
      : 0;

  const subjects = buildSubjectProgress(sorted);
  const rated = subjects.filter((subject) => subject.answered > 0);
  const ranked = [...rated].sort((a, b) => a.accuracy - b.accuracy);

  const masteryValues = Object.values(mastery);
  const weakQuestionIds = masteryValues
    .filter((record) => !record.lastCorrect || record.correct / Math.max(1, record.seen) < 0.5)
    .sort((a, b) => a.correct / Math.max(1, a.seen) - b.correct / Math.max(1, b.seen))
    .map((record) => record.questionId);

  const masteredCount = masteryValues.filter(
    (record) => record.seen >= 2 && record.correct / record.seen >= 0.8,
  ).length;

  const recentAverage = average(scores.slice(0, 3));
  const { score: readiness, label: readinessLabel } = computeReadiness(
    recentAverage,
    subjects,
    masteryValues.length,
    bankSize,
  );

  return {
    totalAttempts: sorted.length,
    totalQuestions: sorted.reduce((sum, entry) => sum + entry.totalQuestions, 0),
    bestScore: scores.length > 0 ? Math.max(...scores) : 0,
    averageScore: Math.round(average(scores)),
    recentAverage: Math.round(recentAverage),
    passRate:
      sorted.length > 0
        ? Math.round((sorted.filter((entry) => entry.passed).length / sorted.length) * 100)
        : 0,
    averageDuration: Math.round(average(sorted.map((entry) => entry.timeSpent))),
    trend,
    momentum,
    subjects,
    weakest: ranked[0] ?? null,
    strongest: ranked[ranked.length - 1] ?? null,
    streak: buildStreak(sorted),
    readiness,
    readinessLabel,
    weakQuestionIds,
    masteredCount,
    seenCount: masteryValues.length,
  };
}

/** Threshold helper shared by the score pills across screens. */
export function scoreTone(percentage: number): 'success' | 'warning' | 'danger' {
  if (percentage >= 75) return 'success';
  if (percentage >= OVERALL_MIN_PASS) return 'warning';
  return 'danger';
}
