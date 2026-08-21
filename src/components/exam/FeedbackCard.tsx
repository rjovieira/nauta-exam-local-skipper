import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MotiView } from 'moti';
import { Ionicons } from '@expo/vector-icons';

import ReportButton from '@/components/report/ReportButton';
import { useAppTheme } from '@/theme';

interface FeedbackCardProps {
  isCorrect: boolean;
  explanation: string;
  onReport?: () => void;
}

export default function FeedbackCard({ isCorrect, explanation, onReport }: FeedbackCardProps) {
  const theme = useAppTheme();
  const tint = isCorrect ? theme.colors.success : theme.colors.danger;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          borderRadius: theme.radius.lg,
          padding: theme.spacing.lg,
          borderWidth: 1.5,
          borderColor: tint,
          backgroundColor: isCorrect ? theme.colors.successSoft : theme.colors.dangerSoft,
          gap: theme.spacing.sm,
        },
        header: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
        title: { ...theme.type.h3, color: tint, flex: 1 },
        explanation: { ...theme.type.bodySm, color: theme.colors.textSecondary },
        footer: {
          flexDirection: 'row',
          justifyContent: 'flex-end',
          marginTop: theme.spacing.xs,
          marginBottom: -theme.spacing.sm,
        },
      }),
    [theme, tint, isCorrect],
  );

  return (
    <MotiView
      from={{ opacity: 0, translateY: 20 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: 'spring', damping: 18, stiffness: 200 }}
      style={styles.container}
    >
      <View style={styles.header}>
        <Ionicons
          name={isCorrect ? 'checkmark-circle' : 'close-circle'}
          size={26}
          color={tint}
        />
        <Text style={styles.title}>{isCorrect ? 'Correto!' : 'Incorreto'}</Text>
      </View>
      <Text style={styles.explanation}>{explanation}</Text>
      {onReport ? (
        <View style={styles.footer}>
          <ReportButton onPress={onReport} />
        </View>
      ) : null}
    </MotiView>
  );
}
