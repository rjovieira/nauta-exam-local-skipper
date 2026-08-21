import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MotiView } from 'moti';
import { Ionicons } from '@expo/vector-icons';

import Badge from '@/components/ui/Badge';
import { getSubjectInfo } from '@/data/subjects';
import { useAppTheme } from '@/theme';
import type { Question } from '@/utils/examEngine';

interface QuestionCardProps {
  question: Question;
  index: number;
  total: number;
  bookmarked?: boolean;
  onToggleBookmark?: () => void;
}

export default function QuestionCard({
  question,
  index,
  total,
  bookmarked,
  onToggleBookmark,
}: QuestionCardProps) {
  const theme = useAppTheme();
  const subject = getSubjectInfo(question.subject);
  const tint = theme.subject(question.subject);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          backgroundColor: theme.colors.surface,
          borderRadius: theme.radius.lg,
          padding: theme.spacing.lg,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: theme.colors.border,
          ...theme.shadow('sm'),
        },
        header: {
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: theme.spacing.sm,
          marginBottom: theme.spacing.md,
        },
        right: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
        counter: {
          ...theme.type.caption,
          color: theme.colors.textMuted,
          fontVariant: ['tabular-nums'],
        },
        bookmark: { padding: 6, borderRadius: theme.radius.full },
        questionText: {
          ...theme.type.bodyLg,
          fontFamily: theme.fontFamily.medium,
          color: theme.colors.text,
        },
      }),
    [theme],
  );

  return (
    <MotiView
      key={question.id}
      from={{ opacity: 0, translateY: 16 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: 'timing', duration: theme.duration.base }}
      style={styles.container}
    >
      <View style={styles.header}>
        <Badge label={subject.name} icon={subject.icon} color={tint} size="sm" />
        <View style={styles.right}>
          <Text style={styles.counter}>
            {index + 1} / {total}
          </Text>
          {onToggleBookmark ? (
            <Ionicons
              name={bookmarked ? 'bookmark' : 'bookmark-outline'}
              size={20}
              color={bookmarked ? theme.colors.accent : theme.colors.textMuted}
              onPress={onToggleBookmark}
              suppressHighlighting
              accessibilityRole="button"
              accessibilityLabel={bookmarked ? 'Remover dos guardados' : 'Guardar pergunta'}
              style={styles.bookmark}
            />
          ) : null}
        </View>
      </View>
      <Text style={styles.questionText}>{question.question}</Text>
    </MotiView>
  );
}
