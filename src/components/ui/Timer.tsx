import React, { useMemo } from 'react';
import { StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';

import { formatTime } from '@/utils/examEngine';
import { useAppTheme } from '@/theme';

interface TimerProps {
  seconds: number;
  compact?: boolean;
}

export default function Timer({ seconds, compact = false }: TimerProps) {
  const theme = useAppTheme();
  const isWarning = seconds < 300;
  const isCritical = seconds < 60;

  const tint = isCritical
    ? theme.colors.danger
    : isWarning
      ? theme.colors.warning
      : theme.colors.textSecondary;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.xs,
          backgroundColor: isCritical
            ? theme.colors.dangerSoft
            : isWarning
              ? theme.colors.warningSoft
              : theme.colors.bgSunken,
          paddingHorizontal: compact ? theme.spacing.sm : theme.spacing.md,
          paddingVertical: compact ? 6 : theme.spacing.sm,
          borderRadius: theme.radius.full,
        },
        text: {
          fontFamily: theme.fontFamily.semibold,
          fontSize: compact ? theme.fontSize.sm : theme.fontSize.md,
          color: tint,
          fontVariant: ['tabular-nums'],
        },
      }),
    [theme, tint, isWarning, isCritical, compact],
  );

  return (
    <MotiView
      // Pulse only in the final minute, as an ambient warning.
      from={{ scale: 1 }}
      animate={{ scale: isCritical ? 1.04 : 1 }}
      transition={{ loop: isCritical, type: 'timing', duration: 600 }}
      style={styles.container}
    >
      <Ionicons name="time-outline" size={compact ? 15 : 18} color={tint} />
      <Text style={styles.text} accessibilityLabel={`Tempo restante ${formatTime(seconds)}`}>
        {formatTime(seconds)}
      </Text>
    </MotiView>
  );
}
