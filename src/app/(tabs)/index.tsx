import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { MotiView } from 'moti';
import { Ionicons } from '@expo/vector-icons';

import Screen from '@/components/ui/Screen';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import ProgressBar from '@/components/ui/ProgressBar';
import SectionHeader from '@/components/ui/SectionHeader';
import Grid from '@/components/ui/Grid';
import { ALL_QUESTIONS, useExam, type ExamMode } from '@/contexts/ExamContext';
import { useAuth } from '@/contexts/AuthContext';
import { getExamHistory, getMastery } from '@/utils/storage';
import { buildProgressSummary, type ProgressSummary } from '@/utils/stats';
import { useAppTheme } from '@/theme';
import { REAL_EXAM_QUESTION_COUNT } from '@/data/subjects';

type ModeId = ExamMode | 'bank';

interface ModeCard {
  id: ModeId;
  title: string;
  subtitle: string;
  meta: string;
  icon: string;
  gradient: 'primary' | 'study' | 'custom' | 'bank';
}

const MODE_CARDS: ModeCard[] = [
  {
    id: 'real',
    title: 'Exame Real',
    subtitle: 'Simulação oficial',
    meta: `${REAL_EXAM_QUESTION_COUNT} perguntas · 180 min · sem feedback`,
    icon: 'compass',
    gradient: 'primary',
  },
  {
    id: 'study',
    title: 'Modo Estudo',
    subtitle: 'Ao teu ritmo',
    meta: 'Feedback imediato · explicações detalhadas',
    icon: 'book',
    gradient: 'study',
  },
  {
    id: 'custom',
    title: 'Personalizado',
    subtitle: 'À tua medida',
    meta: 'Escolhe matérias, duração e nº de perguntas',
    icon: 'options',
    gradient: 'custom',
  },
  {
    id: 'bank',
    title: 'Banco de Questões',
    subtitle: 'Consulta e pesquisa',
    meta: `${ALL_QUESTIONS.length} perguntas · respostas e explicações`,
    icon: 'library',
    gradient: 'bank',
  },
];

export default function HomeScreen() {
  const router = useRouter();
  const theme = useAppTheme();
  const { startExam } = useExam();
  const { profile } = useAuth();

  const [summary, setSummary] = useState<ProgressSummary | null>(null);
  const [starting, setStarting] = useState<ModeId | null>(null);

  const load = useCallback(async () => {
    const [history, mastery] = await Promise.all([getExamHistory(), getMastery()]);
    setSummary(buildProgressSummary(history, mastery, ALL_QUESTIONS.length));
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const handleMode = async (mode: ModeId) => {
    if (mode === 'bank') {
      router.push('/questions');
      return;
    }
    if (mode === 'custom') {
      router.push('/exam/setup');
      return;
    }
    setStarting(mode);
    // Question selection reads the mastery table, so wait for it before
    // navigating or the exam screen would mount with an empty list.
    await startExam(mode);
    setStarting(null);
    router.push(`/exam/${mode}`);
  };

  const startDrill = async () => {
    if (!summary?.weakQuestionIds.length) return;
    setStarting('drill');
    await startExam('drill', {
      questionCount: Math.min(20, summary.weakQuestionIds.length),
      restrictToIds: summary.weakQuestionIds.slice(0, 60),
    });
    setStarting(null);
    router.push('/exam/drill');
  };

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Bom dia';
    if (hour < 20) return 'Boa tarde';
    return 'Boa noite';
  }, []);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        hero: {
          paddingTop: theme.spacing.lg,
          paddingBottom: theme.spacing.xl,
        },
        heroTop: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
        anchor: {
          width: 48,
          height: 48,
          borderRadius: 16,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.accentSoft,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: theme.alpha(theme.colors.accent, 0.4),
        },
        greeting: { ...theme.type.caption, color: theme.colors.textMuted },
        name: { ...theme.type.h2, color: theme.colors.text },
        title: {
          ...theme.type.hero,
          color: theme.colors.text,
          marginTop: theme.spacing.lg,
        },
        subtitle: {
          ...theme.type.body,
          color: theme.colors.textSecondary,
          marginTop: theme.spacing.xs,
          maxWidth: 460,
        },
        readinessCard: { marginTop: theme.spacing.lg, gap: theme.spacing.md },
        readinessTop: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: theme.spacing.md,
        },
        readinessLabel: { ...theme.type.overline, color: theme.colors.textMuted },
        readinessValue: {
          fontFamily: theme.fontFamily.headingBold,
          fontSize: theme.fontSize.hero,
          color: theme.colors.text,
          fontVariant: ['tabular-nums'],
        },
        readinessRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
        readinessUnit: {
          fontFamily: theme.fontFamily.semibold,
          fontSize: theme.fontSize.lg,
          color: theme.colors.textMuted,
        },
        readinessHint: { ...theme.type.bodySm, color: theme.colors.textSecondary },
        streakRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
          paddingTop: theme.spacing.sm,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: theme.colors.border,
        },
        streakText: { ...theme.type.bodySm, color: theme.colors.textSecondary, flex: 1 },
        modeCard: { minHeight: 132, justifyContent: 'space-between', gap: theme.spacing.md },
        modeTop: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.md },
        modeIcon: {
          width: 46,
          height: 46,
          borderRadius: 14,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(255,255,255,0.18)',
        },
        modeTextWrap: { flex: 1, gap: 2 },
        modeTitle: {
          fontFamily: theme.fontFamily.headingSemibold,
          fontSize: theme.fontSize.lg,
          color: '#FFFFFF',
        },
        modeSubtitle: {
          fontFamily: theme.fontFamily.medium,
          fontSize: theme.fontSize.sm,
          color: 'rgba(255,255,255,0.82)',
        },
        modeMeta: {
          fontFamily: theme.fontFamily.regular,
          fontSize: theme.fontSize.xs,
          color: 'rgba(255,255,255,0.75)',
          lineHeight: theme.fontSize.xs * 1.45,
        },
        section: { marginTop: theme.spacing.xl },
        drillCard: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.md,
        },
        drillIcon: {
          width: 46,
          height: 46,
          borderRadius: 14,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.warningSoft,
        },
        drillText: { flex: 1, gap: 2 },
        drillTitle: { ...theme.type.h3, color: theme.colors.text },
        drillMeta: { ...theme.type.bodySm, color: theme.colors.textMuted },
      }),
    [theme],
  );

  const hasHistory = (summary?.totalAttempts ?? 0) > 0;

  return (
    <Screen width="wide">
      <MotiView
        from={{ opacity: 0, translateY: -12 }}
        animate={{ opacity: 1, translateY: 0 }}
        transition={{ type: 'timing', duration: theme.duration.page }}
        style={styles.hero}
      >
        <View style={styles.heroTop}>
          <View style={styles.anchor}>
            <Ionicons name="boat" size={24} color={theme.colors.accent} />
          </View>
          <View>
            <Text style={styles.greeting}>{greeting},</Text>
            <Text style={styles.name}>{profile?.displayName ?? 'Navegador'}</Text>
          </View>
        </View>
        <Text style={styles.title}>Carta de{'\n'}Patrão Local</Text>
        <Text style={styles.subtitle}>
          Preparação para o exame oficial de navegação de recreio.
        </Text>
      </MotiView>

      {hasHistory && summary ? (
        <MotiView
          from={{ opacity: 0, translateY: 16 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: theme.duration.slow, delay: 100 }}
        >
          <Card style={styles.readinessCard}>
            <View style={styles.readinessTop}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.readinessLabel}>Preparação estimada</Text>
                <View style={styles.readinessRow}>
                  <Text style={styles.readinessValue}>{summary.readiness}</Text>
                  <Text style={styles.readinessUnit}>/ 100</Text>
                </View>
              </View>
              <Badge
                label={summary.readinessLabel}
                icon={summary.readiness >= 80 ? 'ribbon' : 'trending-up'}
                color={
                  summary.readiness >= 80
                    ? theme.colors.success
                    : summary.readiness >= 60
                      ? theme.colors.accent
                      : theme.colors.primary
                }
              />
            </View>
            <ProgressBar
              progress={summary.readiness / 100}
              color={
                summary.readiness >= 80
                  ? theme.colors.success
                  : summary.readiness >= 60
                    ? theme.colors.accent
                    : theme.colors.primary
              }
              height={10}
            />
            <Text style={styles.readinessHint}>
              {summary.weakest && !summary.weakest.meetsMinimum
                ? `Foca-te em ${summary.weakest.name} — estás em ${summary.weakest.accuracy}%, o mínimo é ${summary.weakest.minPass}%.`
                : `Média das últimas tentativas: ${summary.recentAverage}%. Continua assim.`}
            </Text>
            <View style={styles.streakRow}>
              <Ionicons
                name="flame"
                size={18}
                color={summary.streak.current > 0 ? theme.colors.accent : theme.colors.textMuted}
              />
              <Text style={styles.streakText}>
                {summary.streak.current > 0
                  ? `${summary.streak.current} ${summary.streak.current === 1 ? 'dia seguido' : 'dias seguidos'} de estudo`
                  : 'Sem sequência ativa — responde hoje para começar uma.'}
              </Text>
            </View>
          </Card>
        </MotiView>
      ) : null}

      <View style={styles.section}>
        <SectionHeader
          title="Escolhe o teu modo"
          subtitle="Treina como no exame ou estuda com explicações"
        />
        <Grid maxColumns={2}>
          {MODE_CARDS.map((mode, index) => (
            <MotiView
              key={mode.id}
              from={{ opacity: 0, translateY: 20 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'timing', duration: theme.duration.slow, delay: 150 + index * 80 }}
            >
              <Card
                variant="gradient"
                gradientColors={theme.gradient(mode.gradient)}
                onPress={() => handleMode(mode.id)}
                style={styles.modeCard}
                accessibilityLabel={`${mode.title}. ${mode.meta}`}
              >
                <View style={styles.modeTop}>
                  <View style={styles.modeIcon}>
                    <Ionicons name={mode.icon as never} size={24} color="#FFFFFF" />
                  </View>
                  <View style={styles.modeTextWrap}>
                    <Text style={styles.modeTitle}>{mode.title}</Text>
                    <Text style={styles.modeSubtitle}>{mode.subtitle}</Text>
                  </View>
                  {starting === mode.id ? (
                    <Ionicons name="hourglass-outline" size={20} color="#FFFFFF" />
                  ) : (
                    <Ionicons name="arrow-forward" size={20} color="rgba(255,255,255,0.9)" />
                  )}
                </View>
                <Text style={styles.modeMeta}>{mode.meta}</Text>
              </Card>
            </MotiView>
          ))}
        </Grid>
      </View>

      {summary && summary.weakQuestionIds.length >= 5 ? (
        <View style={styles.section}>
          <SectionHeader
            title="Recomendado para ti"
            subtitle="Baseado nas perguntas que falhaste"
          />
          <Card onPress={startDrill} style={styles.drillCard}>
            <View style={styles.drillIcon}>
              <Ionicons name="refresh" size={22} color={theme.colors.accent} />
            </View>
            <View style={styles.drillText}>
              <Text style={styles.drillTitle}>Repetir erradas</Text>
              <Text style={styles.drillMeta}>
                {summary.weakQuestionIds.length} perguntas por dominar · com explicações
              </Text>
            </View>
            <Ionicons
              name={starting === 'drill' ? 'hourglass-outline' : 'chevron-forward'}
              size={20}
              color={theme.colors.textMuted}
            />
          </Card>
        </View>
      ) : null}
    </Screen>
  );
}
