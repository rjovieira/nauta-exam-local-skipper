import React, { useMemo } from 'react';
import { StyleSheet, View, ViewStyle, type StyleProp } from 'react-native';

import { useAppTheme } from '@/theme';
import { useResponsive } from '@/hooks/use-responsive';

interface GridProps {
  children: React.ReactNode;
  /** Column count at the widest breakpoint; narrower widths step down. */
  maxColumns?: 2 | 3;
  gap?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Responsive wrap grid whose items keep a consistent width.
 *
 * A plain `flexWrap` row with `flexGrow` makes a lone item on the final row
 * stretch across the full width, which looks like a layout bug. Invisible
 * fillers complete the last row so every real card keeps its column width.
 */
export default function Grid({ children, maxColumns = 3, gap, style }: GridProps) {
  const theme = useAppTheme();
  const { isMedium, isWide } = useResponsive();
  const spacing = gap ?? theme.spacing.md;

  const columns = !isMedium ? 1 : isWide ? maxColumns : Math.min(2, maxColumns);
  const items = React.Children.toArray(children);
  const fillers = columns > 1 ? (columns - (items.length % columns)) % columns : 0;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing },
        item: {
          flexGrow: 1,
          flexShrink: 1,
          // Basis is set slightly under the exact share so rounding never
          // pushes an item onto its own row.
          flexBasis: columns === 1 ? '100%' : `${100 / columns - 1}%`,
        },
        filler: { pointerEvents: 'none' },
      }),
    [spacing, columns],
  );

  return (
    <View style={[styles.row, style]}>
      {items.map((child, index) => (
        <View key={index} style={styles.item}>
          {child}
        </View>
      ))}
      {Array.from({ length: fillers }).map((_, index) => (
        <View key={`filler-${index}`} style={[styles.item, styles.filler]} />
      ))}
    </View>
  );
}
