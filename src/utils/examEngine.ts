import { SubjectKey, SUBJECT_KEYS, SUBJECT_WEIGHTS } from '../data/subjects';

export interface Question {
  id: string;
  subject: SubjectKey;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  assets?: string | null;
  type?: string;
}

export type ExamResultMode = 'real' | 'study' | 'custom' | 'drill';

export interface ExamResult {
  id: string;
  mode: ExamResultMode;
  date: string;
  totalQuestions: number;
  correctAnswers: number;
  percentage: number;
  passed: boolean;
  timeSpent: number; // seconds
  subjectResults: Record<SubjectKey, SubjectResult>;
  answers: AnswerRecord[];
}

export interface SubjectResult {
  total: number;
  correct: number;
  percentage: number;
  passed: boolean;
  minPass: number;
}

export interface AnswerRecord {
  questionId: string;
  selectedAnswer: number | null;
  correctAnswer: number;
  isCorrect: boolean;
}

export interface SelectionOptions {
  /**
   * Question ids the user has previously struggled with. When
   * `prioritiseWeak` is on these are drawn first inside each subject, without
   * changing the subject weighting that makes the exam realistic.
   */
  weakQuestionIds?: string[];
  prioritiseWeak?: boolean;
  /** Restricts the pool to a fixed set of ids (drill and bookmark modes). */
  restrictToIds?: string[];
}

/** Fisher-Yates, in place. */
function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/**
 * Shuffle and select questions for an exam proportionally weighted by subject
 */
export function selectQuestions(
  allQuestions: Question[],
  count: number,
  subjects?: SubjectKey[],
  options: SelectionOptions = {}
): Question[] {
  const { weakQuestionIds, prioritiseWeak, restrictToIds } = options;

  // A restricted pool (drill / bookmarks) has no subject quota to honour —
  // it is simply everything the caller asked for, shuffled.
  if (restrictToIds && restrictToIds.length > 0) {
    const allowed = new Set(restrictToIds);
    const pool = allQuestions.filter(q => allowed.has(q.id));
    return shuffle(pool).slice(0, count);
  }

  const targetSubjects = (subjects && subjects.length > 0) ? subjects : SUBJECT_KEYS;

  // Group available questions by subject
  const poolBySubject: Record<string, Question[]> = {};
  targetSubjects.forEach(s => {
    poolBySubject[s] = [];
  });

  allQuestions.forEach(q => {
    if (poolBySubject[q.subject]) {
      poolBySubject[q.subject].push(q);
    }
  });

  // Calculate total weight of active subjects
  let totalWeight = 0;
  targetSubjects.forEach(s => {
    totalWeight += SUBJECT_WEIGHTS[s] || 1;
  });

  const exactCounts: Record<string, number> = {};
  const allocatedCounts: Record<string, number> = {};
  let totalAllocated = 0;

  targetSubjects.forEach(s => {
    const weight = SUBJECT_WEIGHTS[s] || 1;
    const exact = (count * weight) / totalWeight;
    exactCounts[s] = exact;
    const floor = Math.floor(exact);
    const initial = (count >= targetSubjects.length) ? Math.max(1, floor) : floor;
    allocatedCounts[s] = Math.min(initial, poolBySubject[s].length);
    totalAllocated += allocatedCounts[s];
  });

  // Adjust remaining allocation using Hamilton / largest remainder method
  if (totalAllocated < count) {
    const remainders = targetSubjects
      .map(s => ({
        subject: s,
        rem: exactCounts[s] - allocatedCounts[s],
        available: poolBySubject[s].length - allocatedCounts[s],
      }))
      .filter(r => r.available > 0);

    remainders.sort((a, b) => b.rem - a.rem);

    let diff = count - totalAllocated;
    for (let i = 0; i < diff && remainders.length > 0; i++) {
      const item = remainders[i % remainders.length];
      allocatedCounts[item.subject]++;
      item.available--;
    }
  } else if (totalAllocated > count) {
    const overAllocated = targetSubjects
      .map(s => ({
        subject: s,
        rem: allocatedCounts[s] - exactCounts[s],
      }))
      .filter(r => allocatedCounts[r.subject] > 1);

    overAllocated.sort((a, b) => b.rem - a.rem);

    let diff = totalAllocated - count;
    for (let i = 0; i < diff && overAllocated.length > 0; i++) {
      const item = overAllocated[i % overAllocated.length];
      allocatedCounts[item.subject]--;
    }
  }

  // Shuffle questions in each subject's pool and pick allocated count
  const weakSet = prioritiseWeak && weakQuestionIds?.length
    ? new Set(weakQuestionIds)
    : null;

  const selectedQuestions: Question[] = [];
  targetSubjects.forEach(s => {
    let pool = shuffle([...poolBySubject[s]]);

    // Stable partition after shuffling: weak questions keep a random order
    // among themselves but are drawn before never-missed ones.
    if (weakSet) {
      pool = [
        ...pool.filter(q => weakSet.has(q.id)),
        ...pool.filter(q => !weakSet.has(q.id)),
      ];
    }

    selectedQuestions.push(...pool.slice(0, allocatedCounts[s]));
  });

  // Final Fisher-Yates shuffle to mix subjects naturally
  return shuffle(selectedQuestions);
}

/**
 * Calculate exam results from answers
 */
export function calculateResults(
  questions: Question[],
  answers: Record<number, number>,
  mode: ExamResultMode,
  timeSpent: number,
  subjectMinPass: Record<SubjectKey, number>
): ExamResult {
  const answerRecords: AnswerRecord[] = questions.map((q, i) => ({
    questionId: q.id,
    selectedAnswer: answers[i] ?? null,
    correctAnswer: q.correctAnswer,
    isCorrect: answers[i] === q.correctAnswer,
  }));

  const correctAnswers = answerRecords.filter(a => a.isCorrect).length;
  const percentage = Math.round((correctAnswers / questions.length) * 100);

  // Calculate per-subject results
  const subjectResults: Record<string, SubjectResult> = {};
  const subjectGroups: Record<string, { total: number; correct: number }> = {};

  questions.forEach((q, i) => {
    if (!subjectGroups[q.subject]) {
      subjectGroups[q.subject] = { total: 0, correct: 0 };
    }
    subjectGroups[q.subject].total++;
    if (answers[i] === q.correctAnswer) {
      subjectGroups[q.subject].correct++;
    }
  });

  Object.entries(subjectGroups).forEach(([subject, data]) => {
    const pct = Math.round((data.correct / data.total) * 100);
    const minPass = subjectMinPass[subject as SubjectKey] || 60;
    subjectResults[subject] = {
      total: data.total,
      correct: data.correct,
      percentage: pct,
      passed: pct >= minPass,
      minPass,
    };
  });

  // Overall pass: >= 60% AND all subjects meet minimums
  const allSubjectsPassed = Object.values(subjectResults).every(s => s.passed);
  const passed = percentage >= 60 && allSubjectsPassed;

  return {
    id: `exam-${Date.now()}`,
    mode,
    date: new Date().toISOString(),
    totalQuestions: questions.length,
    correctAnswers,
    percentage,
    passed,
    timeSpent,
    subjectResults: subjectResults as Record<SubjectKey, SubjectResult>,
    answers: answerRecords,
  };
}

/**
 * Format seconds to MM:SS or HH:MM:SS
 */
export function formatTime(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Generate a unique exam ID
 */
export function generateExamId(): string {
  return `exam-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}
