import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';

import { useAppTheme } from '@/theme';
import type { SubjectProgress } from '@/utils/stats';

interface SubjectMasteryBarsProps {
  subjects: SubjectProgress[];
  onSelect?: (subject: SubjectProgress) => void;
}

/**
 * Accuracy per subject against each subject's own pass minimum. Bars are
 * horizontal because the category labels are long Portuguese words — rotating
 * them under a column chart would be unreadable.
 */
export default function SubjectMasteryBars({ subjects, onSelect }: SubjectMasteryBarsProps) {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        list: { gap: theme.spacing.md },
        row: { gap: 7 },
        head: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
        swatch: { width: 10, height: 10, borderRadius: 3 },
        name: {
          ...theme.type.label,
          color: theme.colors.text,
          flex: 1,
        },
        value: {
          fontFamily: theme.fontFamily.headingSemibold,
          fontSize: theme.fontSize.sm,
          color: theme.colors.text,
          fontVariant: ['tabular-nums'],
        },
        muted: { ...theme.type.caption, color: theme.colors.textMuted },
        trackWrap: { justifyContent: 'center' },
        track: {
          height: 10,
          borderRadius: 5,
          backgroundColor: theme.colors.bgSunken,
          overflow: 'hidden',
        },
        fill: { height: '100%', borderRadius: 5 },
        threshold: {
          position: 'absolute',
          width: 2,
          height: 16,
          borderRadius: 1,
          backgroundColor: theme.colors.textMuted,
        },
        footRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
        warn: { ...theme.type.caption, color: theme.colors.danger },
      }),
    [theme],
  );

  return (
    <View style={styles.list}>
      {subjects.map((subject, index) => {
        const tint = theme.subject(subject.key);
        const hasData = subject.answered > 0;
        const below = hasData && !subject.meetsMinimum;

        const row = (
          <View style={styles.row}>
            <View style={styles.head}>
              <View style={[styles.swatch, { backgroundColor: tint }]} />
              <Text style={styles.name} numberOfLines={1}>
                {subject.name}
              </Text>
              {hasData ? (
                <Text style={styles.value}>{subject.accuracy}%</Text>
              ) : (
                <Text style={styles.muted}>sem dados</Text>
              )}
            </View>

            <View style={styles.trackWrap}>
              <View style={styles.track}>
                <MotiView
                  from={{ width: '0%' }}
                  animate={{ width: `${Math.min(subject.accuracy, 100)}%` }}
                  transition={{ type: 'timing', duration: 500, delay: index * 60 }}
                  style={[styles.fill, { backgroundColor: tint }]}
                />
              </View>
              {/* Each subject's own minimum, which is what actually gates the exam. */}
              <View style={[styles.threshold, { left: `${subject.minPass}%` }]} />
            </View>

            <View style={styles.footRow}>
              {below ? (
                <>
                  <Ionicons name="alert-circle" size={12} color={theme.colors.danger} />
                  <Text style={styles.warn}>
                    abaixo do mínimo de {subject.minPass}%
                  </Text>
                </>
              ) : (
                <Text style={styles.muted}>
                  {hasData
                    ? `${subject.correct}/${subject.answered} certas · mínimo ${subject.minPass}%`
                    : `mínimo ${subject.minPass}%`}
                </Text>
              )}
            </View>
          </View>
        );

        return onSelect ? (
          <Pressable
            key={subject.key}
            onPress={() => onSelect(subject)}
            accessibilityRole="button"
            accessibilityLabel={`${subject.name}: ${subject.accuracy}% de acerto, mínimo ${subject.minPass}%`}
          >
            {row}
          </Pressable>
        ) : (
          <View key={subject.key}>{row}</View>
        );
      })}
    </View>
  );
}
