import React, { useMemo } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MotiView } from 'moti';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '@/theme';
import { useResponsive } from '@/hooks/use-responsive';

interface SheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

/**
 * Bottom sheet on phones, centred dialog from tablet up. One component so
 * modals do not have to branch on platform themselves.
 */
export default function Sheet({
  visible,
  onClose,
  title,
  subtitle,
  children,
  footer,
}: SheetProps) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { isMedium } = useResponsive();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        backdrop: {
          flex: 1,
          backgroundColor: theme.colors.overlay,
          justifyContent: isMedium ? 'center' : 'flex-end',
          alignItems: 'center',
        },
        sheet: {
          width: '100%',
          maxWidth: isMedium ? 520 : undefined,
          maxHeight: '88%',
          backgroundColor: theme.colors.bgElevated,
          borderTopLeftRadius: theme.radius.xxl,
          borderTopRightRadius: theme.radius.xxl,
          borderBottomLeftRadius: isMedium ? theme.radius.xxl : 0,
          borderBottomRightRadius: isMedium ? theme.radius.xxl : 0,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: theme.colors.border,
          overflow: 'hidden',
          ...theme.shadow('lg'),
        },
        grabber: {
          alignSelf: 'center',
          width: 40,
          height: 4,
          borderRadius: 2,
          backgroundColor: theme.colors.borderStrong,
          marginTop: theme.spacing.sm,
        },
        header: {
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: theme.spacing.md,
          padding: theme.spacing.lg,
          paddingBottom: theme.spacing.md,
        },
        headerText: { flex: 1, gap: 4 },
        title: { ...theme.type.h2, color: theme.colors.text },
        subtitle: { ...theme.type.bodySm, color: theme.colors.textMuted },
        close: {
          width: 36,
          height: 36,
          borderRadius: 18,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.bgSunken,
        },
        // flexShrink lets the body give way to the footer instead of
        // overflowing past the sheet's maxHeight and rendering underneath it.
        body: { paddingHorizontal: theme.spacing.lg, flexShrink: 1 },
        footer: {
          backgroundColor: theme.colors.bgElevated,
          padding: theme.spacing.lg,
          paddingBottom: theme.spacing.lg + (isMedium ? 0 : insets.bottom),
          gap: theme.spacing.sm,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: theme.colors.border,
        },
      }),
    [theme, isMedium, insets.bottom],
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={StyleSheet.absoluteFill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Fechar">
          {/* Stop propagation so taps inside the sheet do not dismiss it. */}
          <Pressable onPress={(event) => event.stopPropagation()} style={{ width: '100%', maxWidth: isMedium ? 520 : undefined }}>
            <MotiView
              from={{ opacity: 0, translateY: isMedium ? 12 : 40 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'timing', duration: theme.duration.base }}
              style={styles.sheet}
            >
              {!isMedium ? <View style={styles.grabber} /> : null}
              <View style={styles.header}>
                <View style={styles.headerText}>
                  <Text style={styles.title}>{title}</Text>
                  {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
                </View>
                <Pressable onPress={onClose} style={styles.close} accessibilityRole="button" accessibilityLabel="Fechar">
                  <Ionicons name="close" size={20} color={theme.colors.textSecondary} />
                </Pressable>
              </View>
              <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
                {children}
              </ScrollView>
              {footer ? <View style={styles.footer}>{footer}</View> : null}
            </MotiView>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}
