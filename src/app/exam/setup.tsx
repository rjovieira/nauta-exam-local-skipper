import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';

import Screen from '@/components/ui/Screen';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import SectionHeader from '@/components/ui/SectionHeader';
import { SUBJECTS, SUBJECT_KEYS, SubjectKey } from '@/data/subjects';
import { ALL_QUESTIONS, useExam } from '@/contexts/ExamContext';
import { useAppTheme } from '@/theme';
import { useResponsive } from '@/hooks/use-responsive';

const QUESTION_COUNTS = [10, 15, 20, 30, 40];
const TIME_OPTIONS: { label: string; value: number | null }[] = [
  { label: 'Sem limite', value: null },
  { label: '30 min', value: 30 * 60 },
  { label: '60 min', value: 60 * 60 },
  { label: '90 min', value: 90 * 60 },
  { label: '120 min', value: 120 * 60 },
  { label: '180 min', value: 180 * 60 },
];

export default function SetupScreen() {
  const router = useRouter();
  const theme = useAppTheme();
  const { isMedium } = useResponsive();
  const { startExam } = useExam();

  const [questionCount, setQuestionCount] = useState(20);
  const [selectedSubjects, setSelectedSubjects] = useState<SubjectKey[]>([]);
  const [timeLimit, setTimeLimit] = useState<number | null>(null);
  const [starting, setStarting] = useState(false);

  const toggleSubject = (subject: SubjectKey) => {
    setSelectedSubjects((prev) =>
      prev.includes(subject) ? prev.filter((s) => s !== subject) : [...prev, subject],
    );
  };

  /** How many questions actually exist for the current subject choice. */
  const availableCount = useMemo(() => {
    if (selectedSubjects.length === 0) return ALL_QUESTIONS.length;
    return ALL_QUESTIONS.filter((question) =>
      selectedSubjects.includes(question.subject as SubjectKey),
    ).length;
  }, [selectedSubjects]);

  const effectiveCount = Math.min(questionCount, availableCount);

  const handleStart = async () => {
    setStarting(true);
    const count = await startExam('custom', {
      questionCount: effectiveCount,
      subjects: selectedSubjects,
      timeLimit,
    });
    setStarting(false);
    if (count > 0) router.replace('/exam/custom');
  };

  const styles = useMemo(
    () =>
      StyleSheet.create({
        header: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.md,
          paddingTop: theme.spacing.lg,
          marginBottom: theme.spacing.xl,
        },
        back: {
          width: 40,
          height: 40,
          borderRadius: 20,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.bgSunken,
        },
        title: { ...theme.type.h1, color: theme.colors.text, flex: 1 },
        chips: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
        chip: {
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: 11,
          borderRadius: theme.radius.full,
          borderWidth: 1.5,
          borderColor: theme.colors.border,
          backgroundColor: theme.colors.surface,
          minHeight: 44,
          justifyContent: 'center',
        },
        chipActive: {
          borderColor: theme.colors.primary,
          backgroundColor: theme.colors.primarySoft,
        },
        chipText: { ...theme.type.label, color: theme.colors.textSecondary },
        chipTextActive: { color: theme.colors.primary },
        section: { marginBottom: theme.spacing.xl },
        subjectGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
        subjectChip: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: 11,
          borderRadius: theme.radius.md,
          borderWidth: 1.5,
          borderColor: theme.colors.border,
          backgroundColor: theme.colors.surface,
          minHeight: 46,
          flexBasis: isMedium ? '31%' : '47%',
          flexGrow: 1,
        },
        subjectLabel: { ...theme.type.label, flex: 1 },
        summary: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.md,
          marginBottom: theme.spacing.lg,
        },
        summaryIcon: {
          width: 44,
          height: 44,
          borderRadius: 14,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.primarySoft,
        },
        summaryText: { flex: 1, gap: 2 },
        summaryTitle: { ...theme.type.label, color: theme.colors.text },
        summaryMeta: { ...theme.type.caption, color: theme.colors.textMuted },
      }),
    [theme, isMedium],
  );

  return (
    <Screen
      width="content"
      footer={
        <Button
          title={`Começar · ${effectiveCount} perguntas`}
          onPress={handleStart}
          loading={starting}
          disabled={availableCount === 0}
          fullWidth
          size="lg"
        />
      }
    >
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.back}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
        >
          <Ionicons name="arrow-back" size={20} color={theme.colors.text} />
        </Pressable>
        <Text style={styles.title}>Personalizado</Text>
      </View>

      <MotiView
        from={{ opacity: 0, translateY: 16 }}
        animate={{ opacity: 1, translateY: 0 }}
        transition={{ type: 'timing', duration: theme.duration.slow }}
      >
        <Card style={styles.summary}>
          <View style={styles.summaryIcon}>
            <Ionicons name="options" size={20} color={theme.colors.primary} />
          </View>
          <View style={styles.summaryText}>
            <Text style={styles.summaryTitle}>
              {effectiveCount} perguntas ·{' '}
              {timeLimit ? `${Math.round(timeLimit / 60)} min` : 'sem limite'}
            </Text>
            <Text style={styles.summaryMeta}>
              {selectedSubjects.length === 0
                ? 'Todas as matérias, com o peso do exame real'
                : `${selectedSubjects.length} ${selectedSubjects.length === 1 ? 'matéria' : 'matérias'} · ${availableCount} disponíveis`}
            </Text>
          </View>
        </Card>
      </MotiView>

      <View style={styles.section}>
        <SectionHeader title="Número de perguntas" />
        <View style={styles.chips}>
          {QUESTION_COUNTS.map((count) => {
            const active = questionCount === count;
            const disabled = count > availableCount;
            return (
              <Pressable
                key={count}
                onPress={() => setQuestionCount(count)}
                disabled={disabled}
                style={[styles.chip, active && styles.chipActive, disabled && { opacity: 0.4 }]}
                accessibilityRole="radio"
                accessibilityState={{ selected: active, disabled }}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{count}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Tempo limite" />
        <View style={styles.chips}>
          {TIME_OPTIONS.map((option) => {
            const active = timeLimit === option.value;
            return (
              <Pressable
                key={option.label}
                onPress={() => setTimeLimit(option.value)}
                style={[styles.chip, active && styles.chipActive]}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader
          title="Matérias"
          subtitle="Nenhuma selecionada = todas, com o peso oficial"
        />
        <View style={styles.subjectGrid}>
          {SUBJECT_KEYS.map((key) => {
            const subject = SUBJECTS[key];
            const tint = theme.subject(key);
            const active = selectedSubjects.includes(key);
            return (
              <Pressable
                key={key}
                onPress={() => toggleSubject(key)}
                style={[
                  styles.subjectChip,
                  active && {
                    borderColor: tint,
                    backgroundColor: theme.alpha(tint, theme.isDark ? 0.16 : 0.1),
                  },
                ]}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: active }}
              >
                <Ionicons
                  name={active ? 'checkbox' : 'square-outline'}
                  size={18}
                  color={active ? tint : theme.colors.textMuted}
                />
                <Text
                  style={[
                    styles.subjectLabel,
                    { color: active ? theme.colors.text : theme.colors.textSecondary },
                  ]}
                  numberOfLines={1}
                >
                  {subject.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </Screen>
  );
}
