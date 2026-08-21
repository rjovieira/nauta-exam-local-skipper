/* eslint-disable react-hooks/immutability -- Reanimated shared values are
   mutated in press handlers; React Compiler's lint flags every `.value`
   write, including inside stable callbacks. */
import React, { useMemo } from 'react';
import { Platform, Pressable, StyleSheet, View, ViewStyle, type StyleProp } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { useAppTheme } from '@/theme';

type CardVariant = 'default' | 'glass' | 'gradient' | 'outline' | 'sunken';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: CardVariant;
  gradientColors?: readonly [string, string, ...string[]];
  onPress?: () => void;
  animated?: boolean;
  /** Accent hairline along the top edge, used to tint subject cards. */
  accent?: string;
  padded?: boolean;
  accessibilityLabel?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * The app's surface primitive. Press feedback is a spring scale on touch and
 * a lift + tint on web hover, so the same card feels native on both.
 */
export default function Card({
  children,
  style,
  variant = 'default',
  gradientColors,
  onPress,
  animated = true,
  accent,
  padded = true,
  accessibilityLabel,
}: CardProps) {
  const theme = useAppTheme();
  const scale = useSharedValue(1);
  const hover = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { translateY: hover.value * -3 },
    ],
  }));

  const styles = useMemo(
    () =>
      StyleSheet.create({
        base: {
          borderRadius: theme.radius.lg,
          overflow: 'hidden',
          padding: padded ? theme.spacing.lg : 0,
        },
        default: {
          backgroundColor: theme.colors.surface,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: theme.colors.border,
          ...theme.shadow('md'),
        },
        glass: {
          backgroundColor: theme.colors.surfaceGlass,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: theme.colors.borderStrong,
        },
        outline: {
          backgroundColor: 'transparent',
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: theme.colors.border,
        },
        sunken: {
          backgroundColor: theme.colors.bgSunken,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: theme.colors.border,
        },
        gradient: { borderWidth: 0, ...theme.shadow('md') },
        accent: { height: 3, width: '100%', position: 'absolute', top: 0, left: 0 },
      }),
    [theme, padded],
  );

  const variantStyle =
    variant === 'glass'
      ? styles.glass
      : variant === 'outline'
        ? styles.outline
        : variant === 'sunken'
          ? styles.sunken
          : styles.default;

  const body = (
    <>
      {accent ? <View style={[styles.accent, { backgroundColor: accent }]} /> : null}
      {children}
    </>
  );

  const content =
    variant === 'gradient' ? (
      <LinearGradient
        colors={gradientColors ?? theme.gradient('primary')}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.base, styles.gradient, style]}
      >
        {body}
      </LinearGradient>
    ) : (
      <View style={[styles.base, variantStyle, style]}>{body}</View>
    );

  if (!onPress) {
    return <View>{content}</View>;
  }

  return (
    <AnimatedPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPressIn={() => {
        if (animated) scale.value = withSpring(0.975, theme.spring.press);
      }}
      onPressOut={() => {
        if (animated) scale.value = withSpring(1, theme.spring.press);
      }}
      onHoverIn={() => {
        if (Platform.OS === 'web' && animated) hover.value = withSpring(1, theme.spring.gentle);
      }}
      onHoverOut={() => {
        if (Platform.OS === 'web' && animated) hover.value = withSpring(0, theme.spring.gentle);
      }}
      style={animatedStyle}
    >
      {content}
    </AnimatedPressable>
  );
}
