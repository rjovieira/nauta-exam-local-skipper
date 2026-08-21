import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
} from 'react';

import {
  Question,
  ExamResult,
  ExamResultMode,
  calculateResults,
  selectQuestions,
} from '@/utils/examEngine';
import {
  SUBJECTS,
  SubjectKey,
  REAL_EXAM_QUESTION_COUNT,
  REAL_EXAM_TIME_MINUTES,
} from '@/data/subjects';
import questionsData from '@/data/questions.json';
import { getMastery, getSettings, recordMastery, saveExamResult } from '@/utils/storage';
import { pushResult } from '@/services/sync';
import { useAuth } from './AuthContext';

export const ALL_QUESTIONS = questionsData.questions as unknown as Question[];

export type ExamMode = ExamResultMode;

export interface ExamConfig {
  questionCount: number;
  subjects: SubjectKey[];
  /** In seconds; null means untimed. */
  timeLimit: number | null;
  /** Fixed pool for drill / bookmark sessions. */
  restrictToIds?: string[];
}

interface ExamState {
  mode: ExamMode | null;
  questions: Question[];
  currentIndex: number;
  answers: Record<number, number>;
  timeRemaining: number | null;
  timeSpent: number;
  isFinished: boolean;
  isStarted: boolean;
  /** True while questions are being selected (mastery lookup is async). */
  isPreparing: boolean;
  config: ExamConfig;
  result: ExamResult | null;
  showFeedback: boolean;
}

type ExamAction =
  | { type: 'PREPARE' }
  | { type: 'START_EXAM'; mode: ExamMode; config: ExamConfig; questions: Question[] }
  | { type: 'ANSWER_QUESTION'; questionIndex: number; answerIndex: number }
  | { type: 'NEXT_QUESTION' }
  | { type: 'PREV_QUESTION' }
  | { type: 'GO_TO_QUESTION'; index: number }
  | { type: 'TICK_TIMER' }
  | { type: 'FINISH_EXAM' }
  | { type: 'SHOW_FEEDBACK'; show: boolean }
  | { type: 'RESET' };

const initialState: ExamState = {
  mode: null,
  questions: [],
  currentIndex: 0,
  answers: {},
  timeRemaining: null,
  timeSpent: 0,
  isFinished: false,
  isStarted: false,
  isPreparing: false,
  config: {
    questionCount: REAL_EXAM_QUESTION_COUNT,
    subjects: [],
    timeLimit: null,
  },
  result: null,
  showFeedback: false,
};

export function getDefaultConfig(mode: ExamMode): ExamConfig {
  switch (mode) {
    case 'real':
      return {
        questionCount: REAL_EXAM_QUESTION_COUNT,
        subjects: [],
        timeLimit: REAL_EXAM_TIME_MINUTES * 60,
      };
    case 'study':
      return { questionCount: 10, subjects: [], timeLimit: null };
    case 'drill':
      return { questionCount: 15, subjects: [], timeLimit: null };
    case 'custom':
    default:
      return { questionCount: 20, subjects: [], timeLimit: null };
  }
}

function examReducer(state: ExamState, action: ExamAction): ExamState {
  switch (action.type) {
    case 'PREPARE':
      return { ...initialState, isPreparing: true };

    case 'START_EXAM':
      return {
        ...initialState,
        mode: action.mode,
        questions: action.questions,
        config: action.config,
        timeRemaining: action.config.timeLimit,
        isStarted: true,
        isPreparing: false,
        timeSpent: 0,
      };

    case 'ANSWER_QUESTION':
      return {
        ...state,
        answers: { ...state.answers, [action.questionIndex]: action.answerIndex },
        // Study and drill both teach as you go; the real exam stays silent.
        showFeedback: state.mode === 'study' || state.mode === 'drill',
      };

    case 'NEXT_QUESTION':
      if (state.currentIndex < state.questions.length - 1) {
        return { ...state, currentIndex: state.currentIndex + 1, showFeedback: false };
      }
      return state;

    case 'PREV_QUESTION':
      if (state.currentIndex > 0) {
        return { ...state, currentIndex: state.currentIndex - 1, showFeedback: false };
      }
      return state;

    case 'GO_TO_QUESTION':
      if (action.index >= 0 && action.index < state.questions.length) {
        return { ...state, currentIndex: action.index, showFeedback: false };
      }
      return state;

    case 'TICK_TIMER': {
      if (state.timeRemaining !== null && state.timeRemaining > 0) {
        const newTime = state.timeRemaining - 1;
        return {
          ...state,
          timeRemaining: newTime,
          timeSpent: state.timeSpent + 1,
          isFinished: newTime <= 0,
        };
      }
      return { ...state, timeSpent: state.timeSpent + 1 };
    }

    case 'FINISH_EXAM': {
      if (state.isFinished && state.result) return state;
      const subjectMinPass = {} as Record<SubjectKey, number>;
      Object.entries(SUBJECTS).forEach(([key, val]) => {
        subjectMinPass[key as SubjectKey] = val.minPass;
      });
      return {
        ...state,
        isFinished: true,
        result: calculateResults(
          state.questions,
          state.answers,
          state.mode || 'real',
          state.timeSpent,
          subjectMinPass,
        ),
      };
    }

    case 'SHOW_FEEDBACK':
      return { ...state, showFeedback: action.show };

    case 'RESET':
      return initialState;

    default:
      return state;
  }
}

interface ExamContextValue {
  state: ExamState;
  startExam: (mode: ExamMode, config?: Partial<ExamConfig>) => Promise<number>;
  answerQuestion: (questionIndex: number, answerIndex: number) => void;
  nextQuestion: () => void;
  prevQuestion: () => void;
  goToQuestion: (index: number) => void;
  finishExam: () => void;
  resetExam: () => void;
  currentQuestion: Question | null;
  progress: number;
  answeredCount: number;
}

const ExamContext = createContext<ExamContextValue | null>(null);

export function ExamProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(examReducer, initialState);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const persistedResultId = useRef<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    if (state.isStarted && !state.isFinished) {
      timerRef.current = setInterval(() => dispatch({ type: 'TICK_TIMER' }), 1000);
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [state.isStarted, state.isFinished]);

  const finishExam = useCallback(() => {
    dispatch({ type: 'FINISH_EXAM' });
  }, []);

  // Auto-finish when the countdown runs out.
  useEffect(() => {
    if (
      state.timeRemaining !== null &&
      state.timeRemaining <= 0 &&
      !state.isFinished &&
      state.isStarted
    ) {
      finishExam();
    }
  }, [state.timeRemaining, state.isFinished, state.isStarted, finishExam]);

  /**
   * Selecting questions needs the mastery table and settings, so this is
   * async. Callers should await it before navigating to the exam screen.
   * Resolves with the number of questions actually selected.
   */
  const startExam = useCallback(
    async (mode: ExamMode, overrides?: Partial<ExamConfig>): Promise<number> => {
      dispatch({ type: 'PREPARE' });

      const config: ExamConfig = { ...getDefaultConfig(mode), ...overrides };

      let weakQuestionIds: string[] = [];
      let prioritiseWeak = false;
      try {
        const [settings, mastery] = await Promise.all([getSettings(), getMastery()]);
        prioritiseWeak = settings.prioritiseWeakQuestions && mode !== 'real';
        weakQuestionIds = Object.values(mastery)
          .filter((record) => !record.lastCorrect)
          .map((record) => record.questionId);
      } catch {
        // Weighting is an enhancement; plain random selection is fine.
      }

      const questions = selectQuestions(
        ALL_QUESTIONS,
        config.questionCount,
        config.subjects.length > 0 ? config.subjects : undefined,
        { weakQuestionIds, prioritiseWeak, restrictToIds: config.restrictToIds },
      );

      dispatch({ type: 'START_EXAM', mode, config, questions });
      return questions.length;
    },
    [],
  );

  const answerQuestion = useCallback((questionIndex: number, answerIndex: number) => {
    dispatch({ type: 'ANSWER_QUESTION', questionIndex, answerIndex });
  }, []);

  const nextQuestion = useCallback(() => dispatch({ type: 'NEXT_QUESTION' }), []);
  const prevQuestion = useCallback(() => dispatch({ type: 'PREV_QUESTION' }), []);
  const goToQuestion = useCallback(
    (index: number) => dispatch({ type: 'GO_TO_QUESTION', index }),
    [],
  );
  const resetExam = useCallback(() => dispatch({ type: 'RESET' }), []);

  // Persist once per finished attempt: history, mastery, then cloud mirror.
  useEffect(() => {
    const result = state.result;
    if (!result || persistedResultId.current === result.id) return;
    persistedResultId.current = result.id;

    const questionsById = new Map(state.questions.map((q) => [q.id, q]));

    (async () => {
      await saveExamResult(result);
      await recordMastery(
        result.answers
          // Unanswered questions carry no signal about what the user knows.
          .filter((answer) => answer.selectedAnswer !== null)
          .map((answer) => ({
            questionId: answer.questionId,
            subject: questionsById.get(answer.questionId)?.subject ?? 'safety',
            isCorrect: answer.isCorrect,
          })),
      );
      await pushResult(result, user?.id ?? null);
    })().catch((error) => {
      console.warn('[exam] failed to persist result', error);
    });
  }, [state.result, state.questions, user?.id]);

  const currentQuestion = state.questions[state.currentIndex] || null;
  const progress =
    state.questions.length > 0 ? (state.currentIndex + 1) / state.questions.length : 0;
  const answeredCount = Object.keys(state.answers).length;

  return (
    <ExamContext.Provider
      value={{
        state,
        startExam,
        answerQuestion,
        nextQuestion,
        prevQuestion,
        goToQuestion,
        finishExam,
        resetExam,
        currentQuestion,
        progress,
        answeredCount,
      }}
    >
      {children}
    </ExamContext.Provider>
  );
}

export function useExam() {
  const context = useContext(ExamContext);
  if (!context) {
    throw new Error('useExam must be used within an ExamProvider');
  }
  return context;
}
