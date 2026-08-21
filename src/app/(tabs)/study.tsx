import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { MotiView } from 'moti';
import { Ionicons } from '@expo/vector-icons';

import Screen from '@/components/ui/Screen';
import Card from '@/components/ui/Card';
import SectionHeader from '@/components/ui/SectionHeader';
import ProgressBar from '@/components/ui/ProgressBar';
import Grid from '@/components/ui/Grid';
import { SUBJECTS, SUBJECT_KEYS, SubjectKey } from '@/data/subjects';
import { ALL_QUESTIONS, useExam } from '@/contexts/ExamContext';
import { getBookmarks, getMastery, type MasteryRecord } from '@/utils/storage';
import { useAppTheme } from '@/theme';

/** Per-subject counts drive both the labels and the mastery rings. */
function useSubjectStats(mastery: Record<string, MasteryRecord>) {
  return useMemo(() => {
    const totals: Record<string, { total: number; seen: number; correct: number }> = {};
    SUBJECT_KEYS.forEach((key) => {
      totals[key] = { total: 0, seen: 0, correct: 0 };
    });

    ALL_QUESTIONS.forEach((question) => {
      const bucket = totals[question.subject];
      if (bucket) bucket.total += 1;
    });

    Object.values(mastery).forEach((record) => {
      const bucket = totals[record.subject as SubjectKey];
      if (!bucket) return;
      bucket.seen += 1;
      if (record.correct / Math.max(1, record.seen) >= 0.5) bucket.correct += 1;
    });

    return totals;
  }, [mastery]);
}

export default function StudyScreen() {
  const router = useRouter();
  const theme = useAppTheme();
  const { startExam } = useExam();

  const [mastery, setMastery] = useState<Record<string, MasteryRecord>>({});
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      Promise.all([getMastery(), getBookmarks()]).then(([m, b]) => {
        setMastery(m);
        setBookmarks(b);
      });
    }, []),
  );

  const subjectStats = useSubjectStats(mastery);

  const start = async (config: Parameters<typeof startExam>[1], mode: 'study' | 'drill' = 'study') => {
    if (busy) return;
    setBusy(true);
    const count = await startExam(mode, config);
    setBusy(false);
    if (count > 0) router.push(`/exam/${mode}`);
  };

  const styles = useMemo(
    () =>
      StyleSheet.create({
        header: { paddingTop: theme.spacing.lg, marginBottom: theme.spacing.lg },
        title: { ...theme.type.h1, color: theme.colors.text },
        subtitle: {
          ...theme.type.body,
          color: theme.colors.textSecondary,
          marginTop: theme.spacing.xs,
          maxWidth: 460,
        },
        quickGrid: { marginBottom: theme.spacing.xl },
        quickCard: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
        quickIcon: {
          width: 46,
          height: 46,
          borderRadius: 14,
          alignItems: 'center',
          justifyContent: 'center',
        },
        quickText: { flex: 1, gap: 2 },
        quickTitle: { ...theme.type.h3, color: theme.colors.text },
        quickMeta: { ...theme.type.caption, color: theme.colors.textMuted },
        subjectCard: { gap: theme.spacing.md },
        subjectTop: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
        subjectIcon: {
          width: 42,
          height: 42,
          borderRadius: 13,
          alignItems: 'center',
          justifyContent: 'center',
        },
        subjectText: { flex: 1, gap: 2 },
        subjectName: { ...theme.type.h3, color: theme.colors.text },
        subjectDesc: {
          ...theme.type.caption,
          color: theme.colors.textMuted,
          lineHeight: theme.fontSize.xs * 1.5,
        },
        subjectFoot: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        },
        subjectMeta: { ...theme.type.caption, color: theme.colors.textMuted },
        minPass: { ...theme.type.caption, color: theme.colors.textSecondary },
      }),
    [theme],
  );

  return (
    <Screen width="wide">
      <View style={styles.header}>
        <Text style={styles.title}>Modo Estudo</Text>
        <Text style={styles.subtitle}>
          Escolhe uma matéria ou pratica tudo. Cada resposta traz a explicação da regra.
        </Text>
      </View>

      <Grid maxColumns={3} style={styles.quickGrid}>
        <Card
          onPress={() => start({ questionCount: 15, subjects: [] })}
          style={styles.quickCard}
        >
          <View style={[styles.quickIcon, { backgroundColor: theme.colors.primarySoft }]}>
            <Ionicons name="shuffle" size={22} color={theme.colors.primary} />
          </View>
          <View style={styles.quickText}>
            <Text style={styles.quickTitle}>Todas as matérias</Text>
            <Text style={styles.quickMeta}>15 perguntas aleatórias com feedback</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={theme.colors.textMuted} />
        </Card>

        <Card
          onPress={() =>
            bookmarks.length > 0
              ? start({
                  questionCount: Math.min(20, bookmarks.length),
                  subjects: [],
                  restrictToIds: bookmarks,
                })
              : router.push('/questions')
          }
          style={styles.quickCard}
        >
          <View style={[styles.quickIcon, { backgroundColor: theme.colors.accentSoft }]}>
            <Ionicons name="bookmark" size={22} color={theme.colors.accent} />
          </View>
          <View style={styles.quickText}>
            <Text style={styles.quickTitle}>Guardadas</Text>
            <Text style={styles.quickMeta}>
              {bookmarks.length > 0
                ? `${bookmarks.length} perguntas marcadas para rever`
                : 'Marca perguntas no banco para as praticares aqui'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={theme.colors.textMuted} />
        </Card>

        <Card onPress={() => router.push('/questions')} style={styles.quickCard}>
          <View style={[styles.quickIcon, { backgroundColor: theme.colors.infoSoft }]}>
            <Ionicons name="library" size={22} color={theme.colors.info} />
          </View>
          <View style={styles.quickText}>
            <Text style={styles.quickTitle}>Banco de questões</Text>
            <Text style={styles.quickMeta}>{ALL_QUESTIONS.length} perguntas com explicações</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={theme.colors.textMuted} />
        </Card>
      </Grid>

      <SectionHeader title="Por matéria" subtitle="10 perguntas focadas de cada vez" />

      <Grid maxColumns={3}>
        {SUBJECT_KEYS.map((key, index) => {
          const subject = SUBJECTS[key];
          const tint = theme.subject(key);
          const stats = subjectStats[key];
          const coverage = stats.total > 0 ? stats.seen / stats.total : 0;

          return (
            <MotiView
              key={key}
              from={{ opacity: 0, translateY: 16 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'timing', duration: theme.duration.slow, delay: index * 60 }}
            >
              <Card
                onPress={() => start({ questionCount: 10, subjects: [key] })}
                accent={tint}
                style={styles.subjectCard}
                accessibilityLabel={`Estudar ${subject.name}, ${stats.total} perguntas`}
              >
                <View style={styles.subjectTop}>
                  <View
                    style={[styles.subjectIcon, { backgroundColor: theme.alpha(tint, theme.isDark ? 0.18 : 0.12) }]}
                  >
                    <Ionicons name={subject.icon as never} size={20} color={tint} />
                  </View>
                  <View style={styles.subjectText}>
                    <Text style={styles.subjectName}>{subject.name}</Text>
                    <Text style={styles.subjectDesc} numberOfLines={2}>
                      {subject.description}
                    </Text>
                  </View>
                </View>

                <ProgressBar progress={coverage} color={tint} height={6} />

                <View style={styles.subjectFoot}>
                  <Text style={styles.subjectMeta}>
                    {stats.seen} de {stats.total} vistas
                  </Text>
                  <Text style={styles.minPass}>mín. {subject.minPass}%</Text>
                </View>
              </Card>
            </MotiView>
          );
        })}
      </Grid>
    </Screen>
  );
}
