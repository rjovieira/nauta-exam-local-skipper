import React from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  ViewStyle,
  type StyleProp,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '@/theme';
import { useResponsive } from '@/hooks/use-responsive';

interface ScreenProps {
  children: React.ReactNode;
  /** Scrollable by default; pass false for screens that manage their own list. */
  scroll?: boolean;
  /** `wide` allows multi-column dashboards, `content` keeps a reading measure. */
  width?: 'content' | 'wide' | 'full';
  /** Sticky element rendered above the scroll area. */
  header?: React.ReactNode;
  /** Element pinned to the bottom, outside the scroll area. */
  footer?: React.ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
  edges?: { top?: boolean; bottom?: boolean };
  contentStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
}

/**
 * Every screen's outer shell. Owns the safe-area padding, the responsive
 * gutter and the max-width measure so no screen has to re-derive them — this
 * is what keeps the app readable on a 1440px browser and a 375px phone.
 */
export default function Screen({
  children,
  scroll = true,
  width = 'content',
  header,
  footer,
  onRefresh,
  refreshing = false,
  edges,
  contentStyle,
  style,
}: ScreenProps) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { gutter, contentWidth, wideWidth } = useResponsive();

  const maxWidth =
    width === 'full' ? undefined : width === 'wide' ? wideWidth : contentWidth;

  const paddingTop = edges?.top === false ? 0 : insets.top;
  const paddingBottom = edges?.bottom === false ? 0 : insets.bottom;

  const inner = (
    <View style={[styles.measure, maxWidth ? { maxWidth } : null, contentStyle]}>
      {children}
    </View>
  );

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.bg, paddingTop }, style]}>
      {header ? (
        <View style={styles.headerSlot}>
          <View style={[styles.measure, maxWidth ? { maxWidth } : null, { paddingHorizontal: gutter }]}>
            {header}
          </View>
        </View>
      ) : null}

      {scroll ? (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: gutter, paddingBottom: paddingBottom + theme.spacing.xxl },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={theme.colors.primary}
                colors={[theme.colors.primary]}
                progressBackgroundColor={theme.colors.surface}
              />
            ) : undefined
          }
        >
          {inner}
        </ScrollView>
      ) : (
        <View style={[styles.flex, { paddingHorizontal: gutter }]}>{inner}</View>
      )}

      {footer ? (
        <View
          style={[
            styles.footerSlot,
            {
              paddingHorizontal: gutter,
              paddingBottom: paddingBottom + theme.spacing.md,
              backgroundColor: theme.colors.bgElevated,
              borderTopColor: theme.colors.border,
            },
          ]}
        >
          <View style={[styles.measure, maxWidth ? { maxWidth } : null]}>{footer}</View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1, alignItems: 'center' },
  measure: { width: '100%', alignSelf: 'center' },
  headerSlot: { alignItems: 'center', width: '100%' },
  footerSlot: {
    alignItems: 'center',
    width: '100%',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
  },
});
