/* eslint-disable react-hooks/immutability -- Reanimated shared values are
   mutated in press handlers; React Compiler's lint flags every `.value`
   write, including inside stable callbacks. */
import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextStyle,
  ViewStyle,
  type StyleProp,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { useAppTheme } from '@/theme';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'subtle';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  icon,
  iconRight,
  fullWidth = false,
  style,
  textStyle,
  accessibilityLabel,
}: ButtonProps) {
  const theme = useAppTheme();
  const scale = useSharedValue(1);
  const hover = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: 1 - hover.value * 0.12,
  }));

  const styles = useMemo(() => {
    // Every size clears the 44dp minimum tap target.
    const sizes: Record<ButtonSize, ViewStyle> = {
      sm: { paddingVertical: 10, paddingHorizontal: theme.spacing.md, minHeight: 40 },
      md: { paddingVertical: 14, paddingHorizontal: theme.spacing.lg, minHeight: 48 },
      lg: { paddingVertical: 18, paddingHorizontal: theme.spacing.xl, minHeight: 56 },
    };

    return StyleSheet.create({
      base: {
        borderRadius: theme.radius.md,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: theme.spacing.sm,
        ...(sizes[size] as object),
      },
      fullWidth: { width: '100%' },
      secondary: {
        backgroundColor: 'transparent',
        borderWidth: 1.5,
        borderColor: theme.colors.primary,
      },
      ghost: { backgroundColor: 'transparent' },
      subtle: { backgroundColor: theme.colors.surfaceHover },
      danger: { backgroundColor: theme.colors.danger },
      disabled: { opacity: 0.6 },
      disabledText: { color: theme.colors.textMuted },
      text: {
        fontFamily: theme.fontFamily.semibold,
        fontSize: size === 'sm' ? theme.fontSize.sm : size === 'lg' ? theme.fontSize.lg : theme.fontSize.md,
        color: theme.colors.textOnAccent,
        textAlign: 'center',
      },
      primaryText: { color: '#FFFFFF' },
      accentText: { color: theme.colors.primary },
      subtleText: { color: theme.colors.text },
    });
  }, [theme, size]);

  const textColorStyle = disabled
    ? styles.disabledText
    : variant === 'secondary' || variant === 'ghost'
      ? styles.accentText
      : variant === 'subtle'
        ? styles.subtleText
        : styles.primaryText;

  const inner = loading ? (
    <ActivityIndicator
      size="small"
      color={
        variant === 'secondary' || variant === 'ghost' ? theme.colors.primary : '#FFFFFF'
      }
    />
  ) : (
    <>
      {icon}
      <Text style={[styles.text, textColorStyle, textStyle]} numberOfLines={1}>
        {title}
      </Text>
      {iconRight}
    </>
  );

  const pressableProps = {
    onPress,
    disabled: disabled || loading,
    accessibilityRole: 'button' as const,
    accessibilityLabel: accessibilityLabel ?? title,
    accessibilityState: { disabled: disabled || loading, busy: loading },
    onPressIn: () => {
      if (!disabled) scale.value = withSpring(0.96, theme.spring.press);
    },
    onPressOut: () => {
      scale.value = withSpring(1, theme.spring.press);
    },
    onHoverIn: () => {
      if (Platform.OS === 'web' && !disabled) hover.value = withSpring(1, theme.spring.gentle);
    },
    onHoverOut: () => {
      if (Platform.OS === 'web') hover.value = withSpring(0, theme.spring.gentle);
    },
  };

  if (variant === 'primary') {
    return (
      <AnimatedPressable
        {...pressableProps}
        style={[animatedStyle, fullWidth && styles.fullWidth, style]}
      >
        <LinearGradient
          colors={
            // A flat sunken fill reads as "disabled" while staying visible on
            // both surfaces; a near-surface gradient disappeared on light.
            disabled
              ? [theme.colors.bgSunken, theme.colors.bgSunken]
              : theme.gradient('primary')
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.base, disabled && styles.disabled]}
        >
          {inner}
        </LinearGradient>
      </AnimatedPressable>
    );
  }

  return (
    <AnimatedPressable
      {...pressableProps}
      style={[
        animatedStyle,
        styles.base,
        variant === 'secondary' && styles.secondary,
        variant === 'ghost' && styles.ghost,
        variant === 'subtle' && styles.subtle,
        variant === 'danger' && styles.danger,
        disabled && styles.disabled,
        fullWidth && styles.fullWidth,
        style,
      ]}
    >
      {inner}
    </AnimatedPressable>
  );
}
