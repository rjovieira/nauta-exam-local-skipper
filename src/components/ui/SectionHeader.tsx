import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useAppTheme } from '@/theme';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function SectionHeader({
  title,
  subtitle,
  actionLabel,
  onAction,
}: SectionHeaderProps) {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        row: {
          flexDirection: 'row',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: theme.spacing.md,
          marginBottom: theme.spacing.md,
        },
        text: { flex: 1, gap: 2 },
        title: { ...theme.type.h2, color: theme.colors.text },
        subtitle: { ...theme.type.bodySm, color: theme.colors.textMuted },
        action: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingVertical: 6 },
        actionLabel: {
          fontFamily: theme.fontFamily.semibold,
          fontSize: theme.fontSize.sm,
          color: theme.colors.primary,
        },
      }),
    [theme],
  );

  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} style={styles.action} accessibilityRole="button">
          <Text style={styles.actionLabel}>{actionLabel}</Text>
          <Ionicons name="chevron-forward" size={15} color={theme.colors.primary} />
        </Pressable>
      ) : null}
    </View>
  );
}
