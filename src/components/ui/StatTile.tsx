import React, { useMemo } from 'react';
import { StyleSheet, Text, View, ViewStyle, type StyleProp } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useAppTheme } from '@/theme';

interface StatTileProps {
  label: string;
  value: string | number;
  /** Small unit shown next to the value, e.g. "%". */
  unit?: string;
  icon?: string;
  tint?: string;
  /** Signed change rendered as an up/down chip. */
  delta?: number;
  deltaSuffix?: string;
  style?: StyleProp<ViewStyle>;
}

/** Compact KPI cell used in the dashboard and progress grids. */
export default function StatTile({
  label,
  value,
  unit,
  icon,
  tint,
  delta,
  deltaSuffix = 'pp',
  style,
}: StatTileProps) {
  const theme = useAppTheme();
  const accent = tint ?? theme.colors.primary;
  const deltaTone =
    delta === undefined || delta === 0
      ? theme.colors.textMuted
      : delta > 0
        ? theme.colors.success
        : theme.colors.danger;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          flex: 1,
          minWidth: 140,
          padding: theme.spacing.md,
          borderRadius: theme.radius.lg,
          backgroundColor: theme.colors.surface,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: theme.colors.border,
          gap: 6,
        },
        head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
        iconWrap: {
          width: 28,
          height: 28,
          borderRadius: 9,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.alpha(accent, theme.isDark ? 0.18 : 0.12),
        },
        label: {
          ...theme.type.caption,
          color: theme.colors.textMuted,
          flex: 1,
        },
        valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 3 },
        value: {
          fontFamily: theme.fontFamily.headingBold,
          fontSize: theme.fontSize.xxl,
          color: theme.colors.text,
          fontVariant: ['tabular-nums'],
        },
        unit: {
          fontFamily: theme.fontFamily.semibold,
          fontSize: theme.fontSize.md,
          color: theme.colors.textMuted,
        },
        delta: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 2,
        },
        deltaText: {
          ...theme.type.caption,
          color: deltaTone,
        },
      }),
    [theme, accent, deltaTone],
  );

  return (
    <View style={[styles.container, style]}>
      <View style={styles.head}>
        {icon ? (
          <View style={styles.iconWrap}>
            <Ionicons name={icon as never} size={15} color={accent} />
          </View>
        ) : null}
        <Text style={styles.label} numberOfLines={2}>
          {label}
        </Text>
      </View>
      <View style={styles.valueRow}>
        <Text style={styles.value}>{value}</Text>
        {unit ? <Text style={styles.unit}>{unit}</Text> : null}
      </View>
      {delta !== undefined && delta !== 0 ? (
        <View style={styles.delta}>
          <Ionicons
            name={delta > 0 ? 'trending-up' : 'trending-down'}
            size={13}
            color={deltaTone}
          />
          <Text style={styles.deltaText}>
            {delta > 0 ? '+' : ''}
            {delta} {deltaSuffix}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
