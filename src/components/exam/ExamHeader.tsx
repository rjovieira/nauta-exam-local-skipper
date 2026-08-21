import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import ProgressBar from '@/components/ui/ProgressBar';
import Timer from '@/components/ui/Timer';
import { useAppTheme } from '@/theme';

interface ExamHeaderProps {
  currentIndex: number;
  totalQuestions: number;
  timeRemaining: number | null;
  answeredCount: number;
  onClose?: () => void;
}

export default function ExamHeader({
  currentIndex,
  totalQuestions,
  timeRemaining,
  answeredCount,
  onClose,
}: ExamHeaderProps) {
  const theme = useAppTheme();
  const progress = totalQuestions > 0 ? (currentIndex + 1) / totalQuestions : 0;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: { paddingTop: theme.spacing.sm, paddingBottom: theme.spacing.md, gap: theme.spacing.md },
        topRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: theme.spacing.md,
        },
        closeButton: {
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: theme.colors.bgSunken,
          alignItems: 'center',
          justifyContent: 'center',
        },
        info: { flex: 1 },
        questionCount: {
          fontFamily: theme.fontFamily.semibold,
          fontSize: theme.fontSize.md,
          color: theme.colors.text,
        },
        answeredCount: { ...theme.type.caption, color: theme.colors.textMuted },
      }),
    [theme],
  );

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        {onClose ? (
          <Pressable
            onPress={onClose}
            style={styles.closeButton}
            accessibilityRole="button"
            accessibilityLabel="Sair do exame"
          >
            <Ionicons name="close" size={22} color={theme.colors.text} />
          </Pressable>
        ) : null}
        <View style={styles.info}>
          <Text style={styles.questionCount}>
            Pergunta {currentIndex + 1} de {totalQuestions}
          </Text>
          <Text style={styles.answeredCount}>{answeredCount} respondidas</Text>
        </View>
        {timeRemaining !== null ? <Timer seconds={timeRemaining} /> : null}
      </View>
      <ProgressBar progress={progress} height={5} />
    </View>
  );
}
