import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/theme';
import type { StreakInfo } from '@/utils/stats';

interface StreakStripProps {
  streak: StreakInfo;
  /** Questions/day that counts as a full day, for the ramp's top step. */
  dailyGoal: number;
}

const WEEKDAY_LABELS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];

/**
 * Four weeks of activity. Magnitude is encoded on a single-hue sequential
 * ramp (never the categorical palette), with empty days as a neutral well.
 */
export default function StreakStrip({ streak, dailyGoal }: StreakStripProps) {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: { gap: theme.spacing.sm },
        grid: { flexDirection: 'row', gap: 5, justifyContent: 'space-between' },
        column: { gap: 5, flex: 1 },
        cell: { aspectRatio: 1, borderRadius: 5, minHeight: 12 },
        weekday: {
          ...theme.type.caption,
          color: theme.colors.textMuted,
          textAlign: 'center',
          fontSize: 10,
        },
        legend: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: 5,
        },
        legendLabel: { ...theme.type.caption, color: theme.colors.textMuted },
        legendCell: { width: 10, height: 10, borderRadius: 3 },
      }),
    [theme],
  );

  // Lay out as 4 columns of 7 so it reads as weeks, oldest column first.
  const daily = streak.daily;
  const weeks = useMemo(() => {
    const chunks: (typeof daily)[] = [];
    for (let i = 0; i < daily.length; i += 7) {
      chunks.push(daily.slice(i, i + 7));
    }
    return chunks;
  }, [daily]);

  return (
    <View style={styles.container}>
      <View style={styles.grid}>
        {weeks.map((week, weekIndex) => (
          <View key={weekIndex} style={styles.column}>
            {week.map((day) => {
              const intensity = dailyGoal > 0 ? Math.min(1, day.count / dailyGoal) : 0;
              return (
                <View
                  key={day.date}
                  style={[
                    styles.cell,
                    {
                      backgroundColor:
                        day.count === 0 ? theme.colors.bgSunken : theme.ramp(0.25 + intensity * 0.75),
                    },
                  ]}
                  accessibilityLabel={`${day.date}: ${day.count} perguntas`}
                />
              );
            })}
          </View>
        ))}
      </View>

      <View style={styles.grid}>
        {WEEKDAY_LABELS.slice(0, 4).map((_, index) => (
          <Text key={index} style={[styles.weekday, { flex: 1 }]}>
            {`sem ${index + 1}`}
          </Text>
        ))}
      </View>

      <View style={styles.legend}>
        <Text style={styles.legendLabel}>menos</Text>
        <View style={[styles.legendCell, { backgroundColor: theme.colors.bgSunken }]} />
        {[0.25, 0.5, 0.75, 1].map((step) => (
          <View key={step} style={[styles.legendCell, { backgroundColor: theme.ramp(step) }]} />
        ))}
        <Text style={styles.legendLabel}>mais</Text>
      </View>
    </View>
  );
}
