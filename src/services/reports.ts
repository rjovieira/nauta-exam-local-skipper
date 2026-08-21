import { supabase } from '@/lib/supabase';
import { addReport, updateReport, type QuestionReport, type ReportReason } from '@/utils/storage';
import type { Question } from '@/utils/examEngine';
import * as cloud from './cloud';

export interface ReportInput {
  question: Pick<Question, 'id' | 'subject' | 'question'>;
  reason: ReportReason;
  comment: string;
}

export const REPORT_REASONS: { value: ReportReason; label: string; hint: string }[] = [
  {
    value: 'wrong_answer',
    label: 'Resposta errada',
    hint: 'A opção marcada como correta não é a correta',
  },
  {
    value: 'wrong_explanation',
    label: 'Explicação incorreta',
    hint: 'A explicação contradiz a regra ou está errada',
  },
  {
    value: 'ambiguous',
    label: 'Pergunta ambígua',
    hint: 'Mais do que uma opção pode estar certa',
  },
  { value: 'typo', label: 'Erro de escrita', hint: 'Gralha, acentuação ou formatação' },
  { value: 'outdated', label: 'Desatualizada', hint: 'A legislação ou regra já mudou' },
  { value: 'other', label: 'Outro', hint: 'Descreve abaixo o que está errado' },
];

/**
 * Queues a report locally (so it survives being offline) and attempts an
 * immediate push. The returned record carries the resulting status.
 */
export async function submitReport(
  input: ReportInput,
  userId: string | null,
): Promise<QuestionReport> {
  const report = await addReport({
    questionId: input.question.id,
    questionSubject: input.question.subject,
    questionText: input.question.question,
    reason: input.reason,
    comment: input.comment.trim(),
  });

  if (!supabase) return report;

  try {
    await cloud.pushReport(report, userId);
    await updateReport(report.id, { status: 'synced' });
    return { ...report, status: 'synced' };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro desconhecido';
    await updateReport(report.id, { status: 'failed', lastError: message });
    return { ...report, status: 'failed', lastError: message };
  }
}
