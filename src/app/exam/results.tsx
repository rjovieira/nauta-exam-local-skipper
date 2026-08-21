import React, { useMemo, useState } from 'react';
import { Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MotiView } from 'moti';
import { Ionicons } from '@expo/vector-icons';

import Screen from '@/components/ui/Screen';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import StatTile from '@/components/ui/StatTile';
import SectionHeader from '@/components/ui/SectionHeader';
import ResultsChart from '@/components/exam/ResultsChart';
import ReportQuestionSheet from '@/components/report/ReportQuestionSheet';
import { useExam } from '@/contexts/ExamContext';
import { formatTime, type Question } from '@/utils/examEngine';
import { OVERALL_MIN_PASS } from '@/data/subjects';
import { useAppTheme } from '@/theme';

const MODE_LABELS: Record<string, string> = {
  real: 'Exame Real',
  study: 'Modo Estudo',
  custom: 'Personalizado',
  drill: 'Repetir erradas',
};

export default function ResultsScreen() {
  const router = useRouter();
  const theme = useAppTheme();
  const { state, resetExam, startExam } = useExam();
  const { result } = state;

  const [showReview, setShowReview] = useState(false);
  const [reportTarget, setReportTarget] = useState<Question | null>(null);
  const [retrying, setRetrying] = useState(false);

  const questionsById = useMemo(
    () => new Map(state.questions.map((question) => [question.id, question])),
    [state.questions],
  );

  const wrongAnswers = useMemo(
    () => result?.answers.filter((answer) => !answer.isCorrect) ?? [],
    [result],
  );

  const goHome = () => {
    resetExam();
    router.dismissAll();
    router.replace('/(tabs)');
  };

  const retry = async () => {
    if (!state.mode) return;
    setRetrying(true);
    const config = state.config;
    const count = await startExam(state.mode, config);
    setRetrying(false);
    if (count > 0) router.replace(`/exam/${state.mode}`);
  };

  const retryWrong = async () => {
    const ids = wrongAnswers.map((answer) => answer.questionId);
    if (ids.length === 0) return;
    setRetrying(true);
    const count = await startExam('drill', {
      questionCount: ids.length,
      restrictToIds: ids,
    });
    setRetrying(false);
    if (count > 0) router.replace('/exam/drill');
  };

  const share = async () => {
    if (!result) return;
    const message = `Fiz ${result.percentage}% no simulador da Carta de Patrão Local (${result.correctAnswers}/${result.totalQuestions} certas).`;
    try {
      if (Platform.OS === 'web') {
        if (navigator.share) {
          await navigator.share({ text: message });
        } else {
          await navigator.clipboard.writeText(message);
        }
        return;
      }
      await Share.share({ message });
    } catch {
      // User dismissed the share sheet — nothing to handle.
    }
  };

  const styles = useMemo(
    () =>
      StyleSheet.create({
        center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: theme.spacing.md },
        centerText: { ...theme.type.body, color: theme.colors.textMuted, textAlign: 'center' },
        heroCard: {
          alignItems: 'center',
          gap: theme.spacing.md,
          marginTop: theme.spacing.lg,
          marginBottom: theme.spacing.xl,
        },
        ring: {
          width: 148,
          height: 148,
          borderRadius: 74,
          borderWidth: 10,
          alignItems: 'center',
          justifyContent: 'center',
        },
        score: {
          fontFamily: theme.fontFamily.headingBold,
          fontSize: 46,
          color: theme.colors.text,
          fontVariant: ['tabular-nums'],
        },
        scoreUnit: { ...theme.type.caption, color: theme.colors.textMuted },
        verdict: { ...theme.type.h1, textAlign: 'center' },
        verdictHint: {
          ...theme.type.bodySm,
          color: theme.colors.textSecondary,
          textAlign: 'center',
          maxWidth: 360,
        },
        tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, marginBottom: theme.spacing.xl },
        card: { marginBottom: theme.spacing.xl },
        reviewItem: {
          paddingVertical: theme.spacing.md,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: theme.colors.border,
          gap: theme.spacing.sm,
        },
        reviewQuestion: { ...theme.type.label, color: theme.colors.text },
        reviewLine: { flexDirection: 'row', gap: theme.spacing.sm, alignItems: 'flex-start' },
        reviewText: { ...theme.type.bodySm, flex: 1 },
        reviewExplanation: {
          ...theme.type.caption,
          color: theme.colors.textMuted,
          lineHeight: theme.fontSize.xs * 1.6,
        },
        reviewFoot: { flexDirection: 'row', justifyContent: 'flex-end' },
        reportLink: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 6 },
        reportLinkText: { ...theme.type.caption, color: theme.colors.textMuted },
        actions: { gap: theme.spacing.sm, marginBottom: theme.spacing.xl },
      }),
    [theme],
  );

  if (!result) {
    return (
      <Screen width="content" scroll={false}>
        <View style={styles.center}>
          <Ionicons name="alert-circle-outline" size={44} color={theme.colors.danger} />
          <Text style={styles.centerText}>Nenhum resultado disponível.</Text>
          <Button title="Voltar ao início" onPress={goHome} variant="secondary" />
        </View>
      </Screen>
    );
  }

  const tone = result.passed ? theme.colors.success : theme.colors.danger;
  const failedSubjects = Object.entries(result.subjectResults).filter(
    ([, subject]) => !subject.passed,
  );

  return (
    <>
      <Screen width="content">
        <MotiView
          from={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', damping: 16, stiffness: 160 }}
        >
          <Card style={styles.heroCard}>
            <Badge label={MODE_LABELS[result.mode] ?? result.mode} color={theme.colors.primary} size="sm" />
            <View
              style={[
                styles.ring,
                { borderColor: tone, backgroundColor: theme.alpha(tone, theme.isDark ? 0.14 : 0.08) },
              ]}
            >
              <Text style={styles.score}>{result.percentage}%</Text>
              <Text style={styles.scoreUnit}>
                {result.correctAnswers}/{result.totalQuestions}
              </Text>
            </View>
            <Text style={[styles.verdict, { color: tone }]}>
              {result.passed ? 'Aprovado' : 'Não aprovado'}
            </Text>
            <Text style={styles.verdictHint}>
              {result.passed
                ? 'Atingiste o mínimo global e todos os mínimos por matéria.'
                : result.percentage < OVERALL_MIN_PASS
                  ? `Precisas de pelo menos ${OVERALL_MIN_PASS}% no total.`
                  : `Atingiste o total, mas ficaste abaixo do mínimo em ${failedSubjects.length} ${failedSubjects.length === 1 ? 'matéria' : 'matérias'}.`}
            </Text>
          </Card>
        </MotiView>

        <View style={styles.tiles}>
          <StatTile
            label="Certas"
            value={result.correctAnswers}
            unit={`/${result.totalQuestions}`}
            icon="checkmark-circle-outline"
            tint={theme.colors.success}
          />
          <StatTile
            label="Tempo"
            value={formatTime(result.timeSpent)}
            icon="time-outline"
            tint={theme.colors.info}
          />
          <StatTile
            label="Erradas"
            value={wrongAnswers.length}
            icon="close-circle-outline"
            tint={theme.colors.danger}
          />
        </View>

        <SectionHeader title="Por matéria" />
        <Card style={styles.card}>
          <ResultsChart subjectResults={result.subjectResults} />
        </Card>

        {wrongAnswers.length > 0 ? (
          <>
            <SectionHeader
              title="Rever erradas"
              subtitle={`${wrongAnswers.length} ${wrongAnswers.length === 1 ? 'pergunta' : 'perguntas'}`}
              actionLabel={showReview ? 'Esconder' : 'Mostrar'}
              onAction={() => setShowReview((value) => !value)}
            />
            {showReview ? (
              <Card style={styles.card} padded={false}>
                <View style={{ paddingHorizontal: theme.spacing.lg }}>
                  {wrongAnswers.map((answer, index) => {
                    const question = questionsById.get(answer.questionId);
                    if (!question) return null;
                    return (
                      <View
                        key={answer.questionId}
                        style={[
                          styles.reviewItem,
                          index === wrongAnswers.length - 1 && { borderBottomWidth: 0 },
                        ]}
                      >
                        <Text style={styles.reviewQuestion}>{question.question}</Text>

                        {answer.selectedAnswer !== null ? (
                          <View style={styles.reviewLine}>
                            <Ionicons name="close-circle" size={16} color={theme.colors.danger} />
                            <Text style={[styles.reviewText, { color: theme.colors.danger }]}>
                              {question.options[answer.selectedAnswer]}
                            </Text>
                          </View>
                        ) : (
                          <View style={styles.reviewLine}>
                            <Ionicons name="remove-circle" size={16} color={theme.colors.textMuted} />
                            <Text style={[styles.reviewText, { color: theme.colors.textMuted }]}>
                              Sem resposta
                            </Text>
                          </View>
                        )}

                        <View style={styles.reviewLine}>
                          <Ionicons name="checkmark-circle" size={16} color={theme.colors.success} />
                          <Text style={[styles.reviewText, { color: theme.colors.success }]}>
                            {question.options[question.correctAnswer]}
                          </Text>
                        </View>

                        <Text style={styles.reviewExplanation}>{question.explanation}</Text>

                        <View style={styles.reviewFoot}>
                          <Pressable
                            onPress={() => setReportTarget(question)}
                            style={styles.reportLink}
                            accessibilityRole="button"
                            accessibilityLabel="Reportar esta pergunta"
                            hitSlop={6}
                          >
                            <Ionicons name="flag-outline" size={13} color={theme.colors.textMuted} />
                            <Text style={styles.reportLinkText}>Reportar</Text>
                          </Pressable>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </Card>
            ) : null}
          </>
        ) : null}

        <View style={styles.actions}>
          {wrongAnswers.length > 0 ? (
            <Button
              title={`Praticar as ${wrongAnswers.length} erradas`}
              onPress={retryWrong}
              loading={retrying}
              fullWidth
              icon={<Ionicons name="refresh" size={18} color="#FFFFFF" />}
            />
          ) : null}
          <Button
            title="Repetir sessão"
            onPress={retry}
            variant={wrongAnswers.length > 0 ? 'secondary' : 'primary'}
            loading={retrying}
            fullWidth
          />
          <Button title="Partilhar resultado" onPress={share} variant="subtle" fullWidth />
          <Button title="Voltar ao início" onPress={goHome} variant="ghost" fullWidth />
        </View>
      </Screen>

      <ReportQuestionSheet
        visible={reportTarget !== null}
        onClose={() => setReportTarget(null)}
        question={reportTarget}
      />
    </>
  );
}
