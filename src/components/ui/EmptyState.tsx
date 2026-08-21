import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import Button from './Button';
import { useAppTheme } from '@/theme';

interface EmptyStateProps {
  icon: string;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          alignItems: 'center',
          paddingVertical: theme.spacing.xxl,
          paddingHorizontal: theme.spacing.lg,
          gap: theme.spacing.sm,
        },
        iconWrap: {
          width: 72,
          height: 72,
          borderRadius: 24,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.bgSunken,
          marginBottom: theme.spacing.sm,
        },
        title: { ...theme.type.h3, color: theme.colors.text, textAlign: 'center' },
        description: {
          ...theme.type.bodySm,
          color: theme.colors.textMuted,
          textAlign: 'center',
          maxWidth: 320,
        },
        action: { marginTop: theme.spacing.md },
      }),
    [theme],
  );

  return (
    <View style={styles.container}>
      <View style={styles.iconWrap}>
        <Ionicons name={icon as never} size={32} color={theme.colors.textMuted} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
      {actionLabel && onAction ? (
        <Button title={actionLabel} onPress={onAction} variant="secondary" style={styles.action} />
      ) : null}
    </View>
  );
}
