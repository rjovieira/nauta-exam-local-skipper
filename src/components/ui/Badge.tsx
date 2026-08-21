import React, { useMemo } from 'react';
import { StyleSheet, Text, View, ViewStyle, type StyleProp } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useAppTheme } from '@/theme';

interface BadgeProps {
  label: string;
  icon?: string;
  /** Defaults to the theme primary; pass a subject accent to tint. */
  color?: string;
  size?: 'sm' | 'md';
  /** Solid badges invert the text onto the accent colour. */
  solid?: boolean;
  style?: StyleProp<ViewStyle>;
}

export default function Badge({ label, icon, color, size = 'md', solid = false, style }: BadgeProps) {
  const theme = useAppTheme();
  const tint = color ?? theme.colors.primary;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.xs,
          paddingHorizontal: size === 'sm' ? theme.spacing.sm : theme.spacing.md,
          paddingVertical: size === 'sm' ? 4 : 6,
          borderRadius: theme.radius.full,
          alignSelf: 'flex-start',
          backgroundColor: solid ? tint : theme.alpha(tint, theme.isDark ? 0.18 : 0.12),
          borderWidth: solid ? 0 : StyleSheet.hairlineWidth,
          borderColor: theme.alpha(tint, 0.35),
        },
        text: {
          fontFamily: theme.fontFamily.semibold,
          fontSize: size === 'sm' ? theme.fontSize.xs : theme.fontSize.sm,
          color: solid ? '#FFFFFF' : tint,
        },
      }),
    [theme, tint, size, solid],
  );

  return (
    <View style={[styles.container, style]}>
      {icon ? (
        <Ionicons
          name={icon as never}
          size={size === 'sm' ? 12 : 14}
          color={solid ? '#FFFFFF' : tint}
        />
      ) : null}
      <Text style={styles.text} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}
