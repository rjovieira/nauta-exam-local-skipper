import { supabase } from '@/lib/supabase';
import type { ExamResult, SubjectResult } from '@/utils/examEngine';
import type { MasteryRecord, QuestionReport } from '@/utils/storage';
import type { Profile } from '@/contexts/AuthContext';
import type { SubjectKey } from '@/data/subjects';

/**
 * Thin mapping layer over the Supabase tables. Every function is a no-op that
 * resolves successfully when the cloud is unconfigured, so callers never need
 * to branch on it.
 */

interface ExamResultRow {
  id: string;
  user_id: string;
  mode: string;
  taken_at: string;
  total_questions: number;
  correct_answers: number;
  percentage: number;
  passed: boolean;
  time_spent: number;
  subject_results: Record<string, SubjectResult>;
  answers: ExamResult['answers'];
}

function toRow(result: ExamResult, userId: string): ExamResultRow {
  return {
    id: result.id,
    user_id: userId,
    mode: result.mode,
    taken_at: result.date,
    total_questions: result.totalQuestions,
    correct_answers: result.correctAnswers,
    percentage: result.percentage,
    passed: result.passed,
    time_spent: result.timeSpent,
    subject_results: result.subjectResults,
    answers: result.answers,
  };
}

function fromRow(row: ExamResultRow): ExamResult {
  return {
    id: row.id,
    mode: row.mode as ExamResult['mode'],
    date: row.taken_at,
    totalQuestions: row.total_questions,
    correctAnswers: row.correct_answers,
    percentage: row.percentage,
    passed: row.passed,
    timeSpent: row.time_spent,
    subjectResults: (row.subject_results ?? {}) as Record<SubjectKey, SubjectResult>,
    answers: row.answers ?? [],
  };
}

export async function upsertProfile(profile: Profile): Promise<void> {
  if (!supabase || profile.isLocal) return;
  await supabase.from('profiles').upsert({
    id: profile.id,
    display_name: profile.displayName,
    email: profile.email,
    avatar_url: profile.avatarUrl,
    provider: profile.provider,
    updated_at: new Date().toISOString(),
  });
}

export async function pushResults(results: ExamResult[], userId: string): Promise<void> {
  if (!supabase || results.length === 0) return;
  const { error } = await supabase
    .from('exam_results')
    .upsert(results.map((result) => toRow(result, userId)), { onConflict: 'id' });
  if (error) throw error;
}

export async function fetchResults(userId: string): Promise<ExamResult[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('exam_results')
    .select('*')
    .eq('user_id', userId)
    .order('taken_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data as ExamResultRow[]).map(fromRow);
}

export async function pushReport(report: QuestionReport, userId: string | null): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('question_reports').insert({
    id: report.id,
    user_id: userId,
    question_id: report.questionId,
    question_subject: report.questionSubject,
    question_text: report.questionText,
    reason: report.reason,
    comment: report.comment,
  });
  // A duplicate id means it already landed on a previous attempt.
  if (error && error.code !== '23505') throw error;
}

export async function pushBookmarks(questionIds: string[], userId: string): Promise<void> {
  if (!supabase) return;
  if (questionIds.length > 0) {
    const { error } = await supabase
      .from('bookmarks')
      .upsert(
        questionIds.map((questionId) => ({ user_id: userId, question_id: questionId })),
        { onConflict: 'user_id,question_id' },
      );
    if (error) throw error;
  }
  // Drop anything the device no longer bookmarks.
  const remove = supabase.from('bookmarks').delete().eq('user_id', userId);
  const { error: deleteError } = questionIds.length
    ? await remove.not('question_id', 'in', `(${questionIds.map((id) => `"${id}"`).join(',')})`)
    : await remove;
  if (deleteError) throw deleteError;
}

export async function fetchBookmarks(userId: string): Promise<string[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('bookmarks')
    .select('question_id')
    .eq('user_id', userId);
  if (error) throw error;
  return (data as { question_id: string }[]).map((row) => row.question_id);
}

export async function pushMastery(
  mastery: Record<string, MasteryRecord>,
  userId: string,
): Promise<void> {
  if (!supabase) return;
  const rows = Object.values(mastery).map((record) => ({
    user_id: userId,
    question_id: record.questionId,
    subject: record.subject,
    seen: record.seen,
    correct: record.correct,
    last_seen_at: record.lastSeenAt,
    last_correct: record.lastCorrect,
  }));
  if (rows.length === 0) return;
  const { error } = await supabase
    .from('question_mastery')
    .upsert(rows, { onConflict: 'user_id,question_id' });
  if (error) throw error;
}

export async function fetchMastery(userId: string): Promise<Record<string, MasteryRecord>> {
  if (!supabase) return {};
  const { data, error } = await supabase
    .from('question_mastery')
    .select('*')
    .eq('user_id', userId);
  if (error) throw error;

  const result: Record<string, MasteryRecord> = {};
  (data as {
    question_id: string;
    subject: string;
    seen: number;
    correct: number;
    last_seen_at: string;
    last_correct: boolean;
  }[]).forEach((row) => {
    result[row.question_id] = {
      questionId: row.question_id,
      subject: row.subject,
      seen: row.seen,
      correct: row.correct,
      lastSeenAt: row.last_seen_at,
      lastCorrect: row.last_correct,
    };
  });
  return result;
}
