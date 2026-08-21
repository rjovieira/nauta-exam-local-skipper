import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MotiView } from 'moti';
import { Ionicons } from '@expo/vector-icons';

import { SUBJECTS, SubjectKey } from '@/data/subjects';
import { useAppTheme } from '@/theme';
import type { SubjectResult } from '@/utils/examEngine';

interface ResultsChartProps {
  subjectResults: Record<SubjectKey, SubjectResult>;
}

/**
 * Per-subject breakdown of one attempt. Pass/fail is carried by an icon and
 * the "mín." label as well as colour, since it is the decisive information.
 */
export default function ResultsChart({ subjectResults }: ResultsChartProps) {
  const theme = useAppTheme();
  const entries = Object.entries(subjectResults) as [SubjectKey, SubjectResult][];

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: { gap: theme.spacing.lg },
        row: { gap: 7 },
        header: {
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: theme.spacing.sm,
        },
        label: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, flex: 1 },
        name: { ...theme.type.label, color: theme.colors.text },
        meta: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
        percentage: {
          fontFamily: theme.fontFamily.headingBold,
          fontSize: theme.fontSize.md,
          fontVariant: ['tabular-nums'],
        },
        minimum: { ...theme.type.caption, color: theme.colors.textMuted },
        track: {
          height: 10,
          backgroundColor: theme.colors.bgSunken,
          borderRadius: 5,
          overflow: 'hidden',
        },
        fill: { height: '100%', borderRadius: 5 },
        thresholdWrap: { justifyContent: 'center' },
        threshold: {
          position: 'absolute',
          top: -3,
          width: 2,
          height: 16,
          backgroundColor: theme.colors.textMuted,
          borderRadius: 1,
        },
      }),
    [theme],
  );

  return (
    <View style={styles.container}>
      {entries.map(([subject, result], index) => {
        const info = SUBJECTS[subject];
        if (!info) return null;
        const tint = theme.subject(subject);
        const tone = result.passed ? theme.colors.success : theme.colors.danger;

        return (
          <View key={subject} style={styles.row}>
            <View style={styles.header}>
              <View style={styles.label}>
                <Ionicons name={info.icon as never} size={16} color={tint} />
                <Text style={styles.name} numberOfLines={1}>
                  {info.name}
                </Text>
              </View>
              <View style={styles.meta}>
                <Ionicons
                  name={result.passed ? 'checkmark-circle' : 'alert-circle'}
                  size={15}
                  color={tone}
                />
                <Text style={[styles.percentage, { color: tone }]}>{result.percentage}%</Text>
                <Text style={styles.minimum}>mín. {result.minPass}%</Text>
              </View>
            </View>

            <View style={styles.thresholdWrap}>
              <View style={styles.track}>
                <MotiView
                  from={{ width: '0%' }}
                  animate={{ width: `${Math.min(result.percentage, 100)}%` }}
                  transition={{ type: 'timing', duration: 700, delay: index * 100 }}
                  style={[styles.fill, { backgroundColor: tint }]}
                />
              </View>
              <View style={[styles.threshold, { left: `${result.minPass}%` }]} />
            </View>
          </View>
        );
      })}
    </View>
  );
}
