/* eslint-disable react-hooks/immutability -- Reanimated shared values are
   mutated in press handlers; React Compiler's lint flags every `.value`
   write, including inside stable callbacks. */
import React, { useMemo } from 'react';
import { Platform, Pressable, StyleSheet, Text } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';

import { useAppTheme } from '@/theme';

interface AnswerOptionProps {
  text: string;
  index: number;
  isSelected: boolean;
  isCorrect?: boolean;
  showResult?: boolean;
  onPress: () => void;
  disabled?: boolean;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

export default function AnswerOption({
  text,
  index,
  isSelected,
  isCorrect,
  showResult = false,
  onPress,
  disabled = false,
}: AnswerOptionProps) {
  const theme = useAppTheme();
  const scale = useSharedValue(1);
  const hover = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  // Result state wins over selection state so a wrong pick reads as wrong.
  const state = showResult
    ? isCorrect
      ? 'correct'
      : isSelected
        ? 'wrong'
        : 'idle'
    : isSelected
      ? 'selected'
      : 'idle';

  const styles = useMemo(() => {
    const tone = {
      correct: { border: theme.colors.success, fill: theme.colors.successSoft, text: theme.colors.text },
      wrong: { border: theme.colors.danger, fill: theme.colors.dangerSoft, text: theme.colors.text },
      selected: { border: theme.colors.primary, fill: theme.colors.primarySoft, text: theme.colors.text },
      idle: { border: theme.colors.border, fill: theme.colors.surface, text: theme.colors.textSecondary },
    }[state];

    const badgeFill = {
      correct: theme.colors.success,
      wrong: theme.colors.danger,
      selected: theme.colors.primary,
      idle: theme.colors.bgSunken,
    }[state];

    return StyleSheet.create({
      container: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: theme.spacing.md,
        borderRadius: theme.radius.md,
        borderWidth: 1.5,
        marginBottom: theme.spacing.sm,
        gap: theme.spacing.md,
        minHeight: 56,
        backgroundColor: tone.fill,
        borderColor: tone.border,
      },
      letter: {
        width: 30,
        height: 30,
        borderRadius: 10,
        backgroundColor: badgeFill,
        color: state === 'idle' ? theme.colors.textMuted : '#FFFFFF',
        fontFamily: theme.fontFamily.bold,
        fontSize: theme.fontSize.sm,
        textAlign: 'center',
        lineHeight: 30,
        overflow: 'hidden',
      },
      text: {
        flex: 1,
        color: tone.text,
        fontFamily: state === 'idle' ? theme.fontFamily.regular : theme.fontFamily.medium,
        fontSize: theme.fontSize.md,
        lineHeight: theme.fontSize.md * 1.4,
      },
    });
  }, [theme, state]);

  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ selected: isSelected, disabled }}
      accessibilityLabel={`Opção ${OPTION_LETTERS[index]}: ${text}`}
      onPressIn={() => {
        if (!disabled) scale.value = withSpring(0.98, theme.spring.press);
      }}
      onPressOut={() => {
        scale.value = withSpring(1, theme.spring.press);
      }}
      onHoverIn={() => {
        if (Platform.OS === 'web' && !disabled) hover.value = 1;
      }}
      onHoverOut={() => {
        if (Platform.OS === 'web') hover.value = 0;
      }}
      style={[animatedStyle, styles.container]}
    >
      <Text style={styles.letter}>{OPTION_LETTERS[index]}</Text>
      <Text style={styles.text}>{text}</Text>
      {showResult && isCorrect ? (
        <Ionicons name="checkmark-circle" size={22} color={theme.colors.success} />
      ) : null}
      {showResult && isSelected && !isCorrect ? (
        <Ionicons name="close-circle" size={22} color={theme.colors.danger} />
      ) : null}
    </AnimatedPressable>
  );
}
