import React, { useMemo } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useAppTheme } from '@/theme';
import type { AuthProviderId } from '@/contexts/AuthContext';

interface ProviderButtonProps {
  provider: AuthProviderId;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}

/** Brand marks are inlined as SVG — no network fetch, works offline. */
function GoogleMark() {
  return (
    <Svg width={18} height={18} viewBox="0 0 48 48">
      <Path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.3-.4-3.5z"
      />
      <Path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <Path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.1-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <Path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.6l6.2 5.2C37 41.2 44 36 44 24c0-1.3-.1-2.3-.4-3.5z"
      />
    </Svg>
  );
}

function MicrosoftMark() {
  return (
    <Svg width={18} height={18} viewBox="0 0 23 23">
      <Path fill="#F25022" d="M1 1h10v10H1z" />
      <Path fill="#7FBA00" d="M12 1h10v10H12z" />
      <Path fill="#00A4EF" d="M1 12h10v10H1z" />
      <Path fill="#FFB900" d="M12 12h10v10H12z" />
    </Svg>
  );
}

export default function ProviderButton({
  provider,
  onPress,
  loading = false,
  disabled = false,
}: ProviderButtonProps) {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        button: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: theme.spacing.sm,
          minHeight: 50,
          paddingHorizontal: theme.spacing.lg,
          borderRadius: theme.radius.md,
          borderWidth: 1.5,
          borderColor: theme.colors.borderStrong,
          // Provider guidelines expect a light or white surface behind the mark.
          backgroundColor: theme.isDark ? theme.colors.surfaceStrong : '#FFFFFF',
          opacity: disabled ? 0.5 : 1,
          ...(Platform.OS === 'web' && !disabled ? ({ cursor: 'pointer' } as object) : null),
        },
        label: {
          fontFamily: theme.fontFamily.semibold,
          fontSize: theme.fontSize.md,
          color: theme.isDark ? theme.colors.text : '#1F1F1F',
        },
        markSlot: { width: 18, alignItems: 'center' },
      }),
    [theme, disabled],
  );

  const label = provider === 'google' ? 'Continuar com Google' : 'Continuar com Microsoft';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={styles.button}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
    >
      <View style={styles.markSlot}>
        {loading ? (
          <ActivityIndicator size="small" color={theme.colors.primary} />
        ) : provider === 'google' ? (
          <GoogleMark />
        ) : (
          <MicrosoftMark />
        )}
      </View>
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}
