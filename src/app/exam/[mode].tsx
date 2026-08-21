import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import Screen from '@/components/ui/Screen';
import Button from '@/components/ui/Button';
import Sheet from '@/components/ui/Sheet';
import ExamHeader from '@/components/exam/ExamHeader';
import QuestionCard from '@/components/exam/QuestionCard';
import AnswerOption from '@/components/exam/AnswerOption';
import FeedbackCard from '@/components/exam/FeedbackCard';
import ReportQuestionSheet from '@/components/report/ReportQuestionSheet';
import { useExam, type ExamMode } from '@/contexts/ExamContext';
import { getBookmarks, toggleBookmark } from '@/utils/storage';
import { useAppTheme } from '@/theme';

export default function ExamScreen() {
  const router = useRouter();
  const theme = useAppTheme();
  const { mode } = useLocalSearchParams<{ mode: string }>();
  const {
    state,
    currentQuestion,
    answerQuestion,
    nextQuestion,
    prevQuestion,
    goToQuestion,
    finishExam,
    resetExam,
    answeredCount,
  } = useExam();

  const [exitVisible, setExitVisible] = useState(false);
  const [finishVisible, setFinishVisible] = useState(false);
  const [navigatorVisible, setNavigatorVisible] = useState(false);
  const [reportVisible, setReportVisible] = useState(false);
  const [bookmarks, setBookmarks] = useState<string[]>([]);

  const examMode = (mode || 'real') as ExamMode;
  // Study and drill teach as you go; the real exam withholds feedback.
  const isTutorMode = examMode === 'study' || examMode === 'drill';
  const currentAnswer = state.answers[state.currentIndex];
  const hasAnswered = currentAnswer !== undefined;
  const isLastQuestion = state.currentIndex === state.questions.length - 1;

  useEffect(() => {
    getBookmarks().then(setBookmarks);
  }, []);

  const handleFinish = useCallback(() => {
    if (!isTutorMode && answeredCount < state.questions.length) {
      setFinishVisible(true);
      return;
    }
    finishExam();
    router.replace('/exam/results');
  }, [isTutorMode, answeredCount, state.questions.length, finishExam, router]);

  const handleNext = () => {
    if (isLastQuestion) {
      handleFinish();
    } else {
      nextQuestion();
    }
  };

  const handleExit = () => {
    resetExam();
    setExitVisible(false);
    router.replace('/(tabs)');
  };

  // Keyboard shortcuts make the web build genuinely usable with a keyboard.
  useEffect(() => {
    if (Platform.OS !== 'web' || !currentQuestion) return;
    const onKey = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (['1', '2', '3', '4'].includes(key)) {
        const index = Number(key) - 1;
        if (index < currentQuestion.options.length && !(isTutorMode && hasAnswered)) {
          answerQuestion(state.currentIndex, index);
        }
      } else if (['a', 'b', 'c', 'd'].includes(key)) {
        const index = key.charCodeAt(0) - 97;
        if (index < currentQuestion.options.length && !(isTutorMode && hasAnswered)) {
          answerQuestion(state.currentIndex, index);
        }
      } else if (event.key === 'ArrowRight' || event.key === 'Enter') {
        handleNext();
      } else if (event.key === 'ArrowLeft') {
        prevQuestion();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const styles = useMemo(
    () =>
      StyleSheet.create({
        center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: theme.spacing.md },
        centerText: { ...theme.type.body, color: theme.colors.textMuted, textAlign: 'center' },
        options: { marginTop: theme.spacing.lg },
        feedback: { marginTop: theme.spacing.md },
        hint: {
          ...theme.type.caption,
          color: theme.colors.textMuted,
          textAlign: 'center',
          marginTop: theme.spacing.lg,
        },
        footer: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
        footerSide: { flex: 1 },
        navButton: {
          width: 48,
          height: 48,
          borderRadius: theme.radius.md,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.bgSunken,
        },
        gridSheet: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
        gridCell: {
          width: 46,
          height: 46,
          borderRadius: theme.radius.md,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1.5,
        },
        gridCellText: { ...theme.type.label },
        sheetBody: { ...theme.type.body, color: theme.colors.textSecondary },
      }),
    [theme],
  );

  if (state.isPreparing || (state.isStarted && state.questions.length === 0)) {
    return (
      <Screen width="content" scroll={false}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.centerText}>A preparar as perguntas…</Text>
        </View>
      </Screen>
    );
  }

  if (!currentQuestion) {
    return (
      <Screen width="content" scroll={false}>
        <View style={styles.center}>
          <Ionicons name="alert-circle-outline" size={44} color={theme.colors.danger} />
          <Text style={styles.centerText}>
            Não há perguntas para esta sessão. Volta atrás e tenta outra configuração.
          </Text>
          <Button title="Voltar ao início" onPress={handleExit} variant="secondary" />
        </View>
      </Screen>
    );
  }

  const showResult = isTutorMode && hasAnswered;
  const isBookmarked = bookmarks.includes(currentQuestion.id);

  return (
    <>
      <Screen
        width="content"
        header={
          <ExamHeader
            currentIndex={state.currentIndex}
            totalQuestions={state.questions.length}
            timeRemaining={state.timeRemaining}
            answeredCount={answeredCount}
            onClose={() => setExitVisible(true)}
          />
        }
        footer={
          <View style={styles.footer}>
            <Pressable
              onPress={prevQuestion}
              disabled={state.currentIndex === 0}
              style={[styles.navButton, state.currentIndex === 0 && { opacity: 0.4 }]}
              accessibilityRole="button"
              accessibilityLabel="Pergunta anterior"
            >
              <Ionicons name="chevron-back" size={22} color={theme.colors.text} />
            </Pressable>

            <Pressable
              onPress={() => setNavigatorVisible(true)}
              style={styles.navButton}
              accessibilityRole="button"
              accessibilityLabel="Ver todas as perguntas"
            >
              <Ionicons name="grid-outline" size={20} color={theme.colors.text} />
            </Pressable>

            <View style={styles.footerSide}>
              <Button
                title={isLastQuestion ? 'Terminar' : 'Seguinte'}
                onPress={handleNext}
                disabled={isTutorMode && !hasAnswered}
                fullWidth
                iconRight={
                  <Ionicons
                    name={isLastQuestion ? 'flag' : 'chevron-forward'}
                    size={18}
                    color="#FFFFFF"
                  />
                }
              />
            </View>
          </View>
        }
      >
        <QuestionCard
          question={currentQuestion}
          index={state.currentIndex}
          total={state.questions.length}
          bookmarked={isBookmarked}
          onToggleBookmark={async () => setBookmarks(await toggleBookmark(currentQuestion.id))}
        />

        <View style={styles.options}>
          {currentQuestion.options.map((option, index) => (
            <AnswerOption
              key={`${currentQuestion.id}-${index}`}
              text={option}
              index={index}
              isSelected={currentAnswer === index}
              isCorrect={index === currentQuestion.correctAnswer}
              showResult={showResult}
              disabled={showResult}
              onPress={() => {
                if (showResult) return;
                answerQuestion(state.currentIndex, index);
              }}
            />
          ))}
        </View>

        {showResult ? (
          <View style={styles.feedback}>
            <FeedbackCard
              isCorrect={currentAnswer === currentQuestion.correctAnswer}
              explanation={currentQuestion.explanation}
              onReport={() => setReportVisible(true)}
            />
          </View>
        ) : null}

        {Platform.OS === 'web' ? (
          <Text style={styles.hint}>
            Atalhos: A–D ou 1–4 para responder · ← → para navegar
          </Text>
        ) : null}
      </Screen>

      <Sheet
        visible={navigatorVisible}
        onClose={() => setNavigatorVisible(false)}
        title="Perguntas"
        subtitle={`${answeredCount} de ${state.questions.length} respondidas`}
      >
        <View style={styles.gridSheet}>
          {state.questions.map((question, index) => {
            const answered = state.answers[index] !== undefined;
            const isCurrent = index === state.currentIndex;
            return (
              <Pressable
                key={question.id}
                onPress={() => {
                  goToQuestion(index);
                  setNavigatorVisible(false);
                }}
                style={[
                  styles.gridCell,
                  {
                    borderColor: isCurrent
                      ? theme.colors.primary
                      : answered
                        ? theme.colors.success
                        : theme.colors.border,
                    backgroundColor: answered ? theme.colors.successSoft : 'transparent',
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Ir para pergunta ${index + 1}${answered ? ', respondida' : ''}`}
              >
                <Text
                  style={[
                    styles.gridCellText,
                    { color: answered ? theme.colors.success : theme.colors.textSecondary },
                  ]}
                >
                  {index + 1}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View style={{ height: theme.spacing.lg }} />
      </Sheet>

      <Sheet
        visible={exitVisible}
        onClose={() => setExitVisible(false)}
        title="Sair da sessão?"
        footer={
          <>
            <Button title="Sair sem guardar" onPress={handleExit} variant="danger" fullWidth />
            <Button
              title="Continuar"
              onPress={() => setExitVisible(false)}
              variant="ghost"
              fullWidth
            />
          </>
        }
      >
        <Text style={styles.sheetBody}>
          O progresso desta sessão perde-se e não entra no teu histórico.
        </Text>
        <View style={{ height: theme.spacing.lg }} />
      </Sheet>

      <Sheet
        visible={finishVisible}
        onClose={() => setFinishVisible(false)}
        title="Terminar com perguntas em branco?"
        footer={
          <>
            <Button
              title="Terminar e ver resultado"
              onPress={() => {
                setFinishVisible(false);
                finishExam();
                router.replace('/exam/results');
              }}
              fullWidth
            />
            <Button
              title="Voltar às perguntas"
              onPress={() => setFinishVisible(false)}
              variant="ghost"
              fullWidth
            />
          </>
        }
      >
        <Text style={styles.sheetBody}>
          Ainda tens {state.questions.length - answeredCount} por responder. As que ficarem em
          branco contam como erradas.
        </Text>
        <View style={{ height: theme.spacing.lg }} />
      </Sheet>

      <ReportQuestionSheet
        visible={reportVisible}
        onClose={() => setReportVisible(false)}
        question={currentQuestion}
      />
    </>
  );
}
