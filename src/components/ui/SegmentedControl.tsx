import React, { useMemo } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MotiView } from 'moti';

import { useAppTheme } from '@/theme';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Lets long option sets scroll horizontally instead of squeezing. */
  scrollable?: boolean;
  accent?: string;
}

export default function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  scrollable = false,
  accent,
}: SegmentedControlProps<T>) {
  const theme = useAppTheme();
  const tint = accent ?? theme.colors.primary;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          flexDirection: 'row',
          backgroundColor: theme.colors.bgSunken,
          borderRadius: theme.radius.full,
          padding: 4,
          gap: 4,
        },
        segment: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          paddingVertical: 9,
          paddingHorizontal: theme.spacing.md,
          borderRadius: theme.radius.full,
          minHeight: 38,
        },
        grow: { flex: 1 },
        label: {
          fontFamily: theme.fontFamily.semibold,
          fontSize: theme.fontSize.sm,
          color: theme.colors.textSecondary,
        },
        labelActive: { color: '#FFFFFF' },
        count: {
          fontFamily: theme.fontFamily.medium,
          fontSize: theme.fontSize.xs,
          color: theme.colors.textMuted,
        },
        countActive: { color: 'rgba(255,255,255,0.8)' },
      }),
    [theme],
  );

  const segments = options.map((option) => {
    const active = option.value === value;
    return (
      <Pressable
        key={option.value}
        onPress={() => onChange(option.value)}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        style={[styles.segment, !scrollable && styles.grow]}
      >
        {active ? (
          <MotiView
            from={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'timing', duration: theme.duration.fast }}
            style={[StyleSheet.absoluteFill, { backgroundColor: tint, borderRadius: theme.radius.full }]}
          />
        ) : null}
        <Text style={[styles.label, active && styles.labelActive]} numberOfLines={1}>
          {option.label}
        </Text>
        {option.count !== undefined ? (
          <Text style={[styles.count, active && styles.countActive]}>{option.count}</Text>
        ) : null}
      </Pressable>
    );
  });

  if (scrollable) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.container}
        // Trackpad users expect horizontal scroll to work without shift.
        {...(Platform.OS === 'web' ? { persistentScrollbar: false } : {})}
      >
        {segments}
      </ScrollView>
    );
  }

  return <View style={styles.container}>{segments}</View>;
}
