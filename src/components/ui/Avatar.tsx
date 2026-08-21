import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';

import { useAppTheme } from '@/theme';

interface AvatarProps {
  name: string;
  uri?: string | null;
  size?: number;
}

/** Falls back to initials when the provider gives no picture. */
export default function Avatar({ name, uri, size = 48 }: AvatarProps) {
  const theme = useAppTheme();

  const initials = useMemo(
    () =>
      name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join(''),
    [name],
  );

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.primarySoft,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: theme.colors.border,
          overflow: 'hidden',
        },
        image: { width: '100%', height: '100%' },
        initials: {
          fontFamily: theme.fontFamily.headingSemibold,
          fontSize: size * 0.36,
          color: theme.colors.primary,
        },
      }),
    [theme, size],
  );

  return (
    <View style={styles.container}>
      {uri ? (
        <Image source={{ uri }} style={styles.image} contentFit="cover" transition={200} />
      ) : (
        <Text style={styles.initials}>{initials || '⚓'}</Text>
      )}
    </View>
  );
}
