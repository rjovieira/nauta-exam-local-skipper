import React, { useEffect } from 'react';
import { StyleSheet, View, ViewStyle, type StyleProp } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useAppTheme } from '@/theme';

interface ProgressBarProps {
  /** 0–1. Values outside the range are clamped. */
  progress: number;
  color?: string;
  trackColor?: string;
  height?: number;
  style?: StyleProp<ViewStyle>;
  animated?: boolean;
  /** Draws a marker at this fraction, e.g. the pass threshold. */
  threshold?: number;
}

export default function ProgressBar({
  progress,
  color,
  trackColor,
  height = 8,
  style,
  animated = true,
  threshold,
}: ProgressBarProps) {
  const theme = useAppTheme();
  const value = useSharedValue(0);

  useEffect(() => {
    const clamped = Math.min(Math.max(progress, 0), 1);
    if (animated) {
      value.value = withTiming(clamped, {
        duration: theme.duration.slow,
        easing: Easing.bezier(0.25, 0.1, 0.25, 1),
      });
    } else {
      value.value = clamped;
    }
  }, [progress, animated, value, theme.duration.slow]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${value.value * 100}%` }));

  return (
    <View
      style={[
        styles.track,
        {
          backgroundColor: trackColor ?? theme.colors.bgSunken,
          height,
          borderRadius: height / 2,
        },
        style,
      ]}
      accessibilityRole="progressbar"
      accessibilityValue={{ now: Math.round(progress * 100), min: 0, max: 100 }}
    >
      <Animated.View
        style={[
          styles.fill,
          { backgroundColor: color ?? theme.colors.primary, borderRadius: height / 2 },
          fillStyle,
        ]}
      />
      {threshold !== undefined ? (
        <View
          style={[
            styles.threshold,
            { left: `${Math.min(Math.max(threshold, 0), 1) * 100}%`, backgroundColor: theme.colors.textMuted },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: '100%', overflow: 'hidden', justifyContent: 'center' },
  fill: { height: '100%' },
  threshold: { position: 'absolute', width: 2, height: '100%', opacity: 0.7 },
});
