import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useAppTheme } from '@/theme';

interface ReportButtonProps {
  onPress: () => void;
  compact?: boolean;
}

/** Low-emphasis affordance placed near an answer explanation. */
export default function ReportButton({ onPress, compact = false }: ReportButtonProps) {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        button: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingVertical: 8,
          paddingHorizontal: compact ? 8 : 10,
          borderRadius: theme.radius.full,
          alignSelf: 'flex-start',
          minHeight: 36,
        },
        label: {
          ...theme.type.caption,
          color: theme.colors.textMuted,
        },
      }),
    [theme, compact],
  );

  return (
    <Pressable
      onPress={onPress}
      style={styles.button}
      accessibilityRole="button"
      accessibilityLabel="Reportar problema nesta pergunta"
      hitSlop={8}
    >
      <Ionicons name="flag-outline" size={14} color={theme.colors.textMuted} />
      {!compact ? <Text style={styles.label}>Reportar</Text> : null}
    </Pressable>
  );
}
