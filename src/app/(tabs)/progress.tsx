import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';

import Screen from '@/components/ui/Screen';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import StatTile from '@/components/ui/StatTile';
import SectionHeader from '@/components/ui/SectionHeader';
import EmptyState from '@/components/ui/EmptyState';
import ScoreTrendChart from '@/components/charts/ScoreTrendChart';
import SubjectMasteryBars from '@/components/charts/SubjectMasteryBars';
import StreakStrip from '@/components/charts/StreakStrip';
import { ALL_QUESTIONS, useExam } from '@/contexts/ExamContext';
import { useAuth } from '@/contexts/AuthContext';
import { getExamHistory, getMastery, getSettings, type MasteryRecord } from '@/utils/storage';
import { syncAll } from '@/services/sync';
import { buildProgressSummary, type ProgressSummary } from '@/utils/stats';
import { formatTime, type ExamResult } from '@/utils/examEngine';
import { useAppTheme } from '@/theme';
import { useResponsive } from '@/hooks/use-responsive';

const MODE_LABELS: Record<string, string> = {
  real: 'Exame Real',
  study: 'Estudo',
  custom: 'Personalizado',
  drill: 'Repetir erradas',
};

export default function ProgressScreen() {
  const router = useRouter();
  const theme = useAppTheme();
  const { isMedium } = useResponsive();
  const { user, cloudActive } = useAuth();
  const { startExam } = useExam();

  const [history, setHistory] = useState<ExamResult[]>([]);
  const [mastery, setMastery] = useState<Record<string, MasteryRecord>>({});
  const [dailyGoal, setDailyGoal] = useState(20);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [entries, masteryTable, settings] = await Promise.all([
      getExamHistory(),
      getMastery(),
      getSettings(),
    ]);
    setHistory(entries);
    setMastery(masteryTable);
    setDailyGoal(settings.dailyGoal);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    // Pull anything recorded on another device before recomputing.
    if (user) await syncAll(user.id);
    await load();
    setRefreshing(false);
  };

  const summary: ProgressSummary = useMemo(
    () => buildProgressSummary(history, mastery, ALL_QUESTIONS.length),
    [history, mastery],
  );

  const startDrill = async () => {
    if (summary.weakQuestionIds.length === 0) return;
    const count = await startExam('drill', {
      questionCount: Math.min(20, summary.weakQuestionIds.length),
      restrictToIds: summary.weakQuestionIds.slice(0, 60),
    });
    if (count > 0) router.push('/exam/drill');
  };

  const styles = useMemo(
    () =>
      StyleSheet.create({
        header: { paddingTop: theme.spacing.lg, marginBottom: theme.spacing.lg },
        titleRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: theme.spacing.md,
        },
        title: { ...theme.type.h1, color: theme.colors.text },
        subtitle: {
          ...theme.type.body,
          color: theme.colors.textSecondary,
          marginTop: theme.spacing.xs,
        },
        tiles: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
          marginBottom: theme.spacing.xl,
        },
        card: { marginBottom: theme.spacing.xl },
        chartHead: { marginBottom: theme.spacing.md },
        chartTitle: { ...theme.type.h3, color: theme.colors.text },
        chartHint: { ...theme.type.caption, color: theme.colors.textMuted, marginTop: 2 },
        legendRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.md,
          marginTop: theme.spacing.md,
          flexWrap: 'wrap',
        },
        legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
        legendDot: { width: 9, height: 9, borderRadius: 5 },
        legendLabel: { ...theme.type.caption, color: theme.colors.textMuted },
        streakStats: {
          flexDirection: 'row',
          gap: theme.spacing.lg,
          marginBottom: theme.spacing.md,
        },
        streakStat: { gap: 2 },
        streakValue: {
          fontFamily: theme.fontFamily.headingBold,
          fontSize: theme.fontSize.xl,
          color: theme.colors.text,
        },
        streakLabel: { ...theme.type.caption, color: theme.colors.textMuted },
        attempt: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.md,
          paddingVertical: theme.spacing.md,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: theme.colors.border,
        },
        attemptScore: {
          width: 52,
          height: 52,
          borderRadius: 16,
          alignItems: 'center',
          justifyContent: 'center',
        },
        attemptScoreText: {
          fontFamily: theme.fontFamily.headingBold,
          fontSize: theme.fontSize.md,
          fontVariant: ['tabular-nums'],
        },
        attemptInfo: { flex: 1, gap: 2 },
        attemptMode: { ...theme.type.label, color: theme.colors.text },
        attemptMeta: { ...theme.type.caption, color: theme.colors.textMuted },
        weakBanner: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.md,
          marginBottom: theme.spacing.xl,
        },
        weakIcon: {
          width: 44,
          height: 44,
          borderRadius: 14,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.warningSoft,
        },
        weakText: { flex: 1, gap: 2 },
        weakTitle: { ...theme.type.label, color: theme.colors.text },
        weakMeta: { ...theme.type.caption, color: theme.colors.textMuted },
      }),
    [theme],
  );

  if (history.length === 0) {
    return (
      <Screen width="wide" onRefresh={onRefresh} refreshing={refreshing}>
        <View style={styles.header}>
          <Text style={styles.title}>Progresso</Text>
        </View>
        <EmptyState
          icon="stats-chart-outline"
          title="Ainda sem dados"
          description="Faz o teu primeiro exame ou sessão de estudo e a tua evolução aparece aqui: pontuações ao longo do tempo, domínio por matéria e sequência de estudo."
          actionLabel="Começar a estudar"
          onAction={() => router.push('/(tabs)/study')}
        />
      </Screen>
    );
  }

  return (
    <Screen width="wide" onRefresh={onRefresh} refreshing={refreshing}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Progresso</Text>
            <Text style={styles.subtitle}>
              {summary.totalAttempts} {summary.totalAttempts === 1 ? 'tentativa' : 'tentativas'} ·{' '}
              {summary.totalQuestions} perguntas respondidas
            </Text>
          </View>
          <Badge
            label={cloudActive ? 'Sincronizado' : 'Local'}
            icon={cloudActive ? 'cloud-done-outline' : 'phone-portrait-outline'}
            color={cloudActive ? theme.colors.success : theme.colors.textMuted}
            size="sm"
          />
        </View>
      </View>

      <View style={styles.tiles}>
        <StatTile
          label="Preparação"
          value={summary.readiness}
          unit="/100"
          icon="ribbon-outline"
          tint={theme.colors.primary}
        />
        <StatTile
          label="Média recente"
          value={summary.recentAverage}
          unit="%"
          icon="speedometer-outline"
          tint={theme.colors.info}
          delta={summary.momentum}
        />
        <StatTile
          label="Melhor resultado"
          value={summary.bestScore}
          unit="%"
          icon="trophy-outline"
          tint={theme.colors.accent}
        />
        <StatTile
          label="Taxa de aprovação"
          value={summary.passRate}
          unit="%"
          icon="checkmark-done-outline"
          tint={theme.colors.success}
        />
        <StatTile
          label="Tempo médio"
          value={formatTime(summary.averageDuration)}
          icon="time-outline"
          tint={theme.colors.textSecondary}
        />
        <StatTile
          label="Perguntas dominadas"
          value={summary.masteredCount}
          unit={`/${ALL_QUESTIONS.length}`}
          icon="school-outline"
          tint={theme.colors.success}
        />
      </View>

      {summary.weakQuestionIds.length >= 5 ? (
        <Card onPress={startDrill} style={styles.weakBanner}>
          <View style={styles.weakIcon}>
            <Ionicons name="refresh" size={20} color={theme.colors.accent} />
          </View>
          <View style={styles.weakText}>
            <Text style={styles.weakTitle}>Repetir as que falhaste</Text>
            <Text style={styles.weakMeta}>
              {summary.weakQuestionIds.length} perguntas ainda por dominar
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={theme.colors.textMuted} />
        </Card>
      ) : null}

      <Card style={styles.card}>
        <View style={styles.chartHead}>
          <Text style={styles.chartTitle}>Pontuação ao longo do tempo</Text>
          <Text style={styles.chartHint}>
            Toca num ponto para ver o detalhe · linha tracejada = mínimo de 60%
          </Text>
        </View>
        <ScoreTrendChart points={summary.trend} height={isMedium ? 240 : 190} />
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: theme.colors.success }]} />
            <Text style={styles.legendLabel}>Aprovado</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: theme.colors.danger }]} />
            <Text style={styles.legendLabel}>Reprovado</Text>
          </View>
        </View>
      </Card>

      <Card style={styles.card}>
        <View style={styles.chartHead}>
          <Text style={styles.chartTitle}>Domínio por matéria</Text>
          <Text style={styles.chartHint}>
            A marca vertical em cada barra é o mínimo exigido nessa matéria
          </Text>
        </View>
        <SubjectMasteryBars subjects={summary.subjects} />
      </Card>

      <Card style={styles.card}>
        <View style={styles.chartHead}>
          <Text style={styles.chartTitle}>Sequência de estudo</Text>
          <Text style={styles.chartHint}>Últimas 4 semanas · meta de {dailyGoal} perguntas/dia</Text>
        </View>
        <View style={styles.streakStats}>
          <View style={styles.streakStat}>
            <Text style={styles.streakValue}>{summary.streak.current}</Text>
            <Text style={styles.streakLabel}>dias seguidos</Text>
          </View>
          <View style={styles.streakStat}>
            <Text style={styles.streakValue}>{summary.streak.longest}</Text>
            <Text style={styles.streakLabel}>melhor sequência</Text>
          </View>
        </View>
        <StreakStrip streak={summary.streak} dailyGoal={dailyGoal} />
      </Card>

      <SectionHeader
        title="Tentativas recentes"
        actionLabel={history.length > 5 ? 'Ver todas' : undefined}
        onAction={history.length > 5 ? () => router.push('/history') : undefined}
      />
      <Card padded={false} style={{ paddingHorizontal: theme.spacing.lg }}>
        {history.slice(0, 5).map((entry, index) => {
          const tone = entry.passed ? theme.colors.success : theme.colors.danger;
          return (
            <MotiView
              key={entry.id}
              from={{ opacity: 0, translateX: -12 }}
              animate={{ opacity: 1, translateX: 0 }}
              transition={{ type: 'timing', duration: theme.duration.base, delay: index * 50 }}
              style={[
                styles.attempt,
                index === Math.min(history.length, 5) - 1 && { borderBottomWidth: 0 },
              ]}
            >
              <View
                style={[styles.attemptScore, { backgroundColor: theme.alpha(tone, theme.isDark ? 0.18 : 0.12) }]}
              >
                <Text style={[styles.attemptScoreText, { color: tone }]}>{entry.percentage}%</Text>
              </View>
              <View style={styles.attemptInfo}>
                <Text style={styles.attemptMode}>{MODE_LABELS[entry.mode] ?? entry.mode}</Text>
                <Text style={styles.attemptMeta}>
                  {new Date(entry.date).toLocaleDateString('pt-PT', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}{' '}
                  · {entry.correctAnswers}/{entry.totalQuestions} · {formatTime(entry.timeSpent)}
                </Text>
              </View>
              <Ionicons
                name={entry.passed ? 'checkmark-circle' : 'close-circle'}
                size={20}
                color={tone}
              />
            </MotiView>
          );
        })}
      </Card>
    </Screen>
  );
}
