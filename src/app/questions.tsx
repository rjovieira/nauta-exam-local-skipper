import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import SegmentedControl from '@/components/ui/SegmentedControl';
import ReportQuestionSheet from '@/components/report/ReportQuestionSheet';
import { SUBJECTS, SUBJECT_KEYS, SubjectKey, getSubjectInfo } from '@/data/subjects';
import { ALL_QUESTIONS } from '@/contexts/ExamContext';
import { getBookmarks, getMastery, toggleBookmark, type MasteryRecord } from '@/utils/storage';
import type { Question } from '@/utils/examEngine';
import { useAppTheme, type Theme } from '@/theme';
import { useResponsive } from '@/hooks/use-responsive';

type DifficultyFilter = 'all' | 'easy' | 'medium' | 'hard';
type ScopeFilter = 'all' | 'bookmarked' | 'wrong';

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: 'Fácil',
  medium: 'Média',
  hard: 'Difícil',
};

function difficultyTone(theme: Theme, difficulty: string) {
  if (difficulty === 'easy') return theme.colors.success;
  if (difficulty === 'hard') return theme.colors.danger;
  return theme.colors.accent;
}

/** Strips accents so "navegacao" also matches "navegação". */
function normalise(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

interface QuestionItemProps {
  question: Question;
  number: number;
  bookmarked: boolean;
  mastery?: MasteryRecord;
  onToggleBookmark: () => void;
  onReport: () => void;
}

function QuestionItem({
  question,
  number,
  bookmarked,
  mastery,
  onToggleBookmark,
  onReport,
}: QuestionItemProps) {
  const theme = useAppTheme();
  const [expanded, setExpanded] = useState(false);
  const subject = getSubjectInfo(question.subject);
  const tint = theme.subject(question.subject);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        card: { gap: theme.spacing.md },
        header: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
          flexWrap: 'wrap',
        },
        number: {
          ...theme.type.caption,
          color: theme.colors.textMuted,
          fontVariant: ['tabular-nums'],
        },
        spacer: { flex: 1 },
        iconButton: { padding: 6, borderRadius: theme.radius.full },
        question: { ...theme.type.body, fontFamily: theme.fontFamily.medium, color: theme.colors.text },
        options: { gap: theme.spacing.sm },
        option: {
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: theme.spacing.sm,
          padding: theme.spacing.sm,
          borderRadius: theme.radius.sm,
          borderWidth: 1,
        },
        letter: {
          width: 24,
          height: 24,
          borderRadius: 8,
          alignItems: 'center',
          justifyContent: 'center',
        },
        letterText: { fontFamily: theme.fontFamily.bold, fontSize: theme.fontSize.xs },
        optionText: { ...theme.type.bodySm, flex: 1 },
        explanation: {
          padding: theme.spacing.md,
          borderRadius: theme.radius.md,
          backgroundColor: theme.colors.bgSunken,
          gap: 4,
        },
        explanationLabel: { ...theme.type.overline, color: theme.colors.textMuted },
        explanationText: { ...theme.type.bodySm, color: theme.colors.textSecondary },
        footer: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: theme.spacing.sm,
        },
        footMeta: { ...theme.type.caption, color: theme.colors.textMuted },
        reportLink: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 6 },
      }),
    [theme],
  );

  const accuracy = mastery && mastery.seen > 0 ? Math.round((mastery.correct / mastery.seen) * 100) : null;

  return (
    <Card style={styles.card} accent={tint}>
      <View style={styles.header}>
        <Text style={styles.number}>#{number}</Text>
        <Badge label={subject.name} icon={subject.icon} color={tint} size="sm" />
        <Badge
          label={DIFFICULTY_LABELS[question.difficulty] ?? question.difficulty}
          color={difficultyTone(theme, question.difficulty)}
          size="sm"
        />
        <View style={styles.spacer} />
        <Ionicons
          name={bookmarked ? 'bookmark' : 'bookmark-outline'}
          size={20}
          color={bookmarked ? theme.colors.accent : theme.colors.textMuted}
          onPress={onToggleBookmark}
          suppressHighlighting
          style={styles.iconButton}
          accessibilityRole="button"
          accessibilityLabel={bookmarked ? 'Remover dos guardados' : 'Guardar pergunta'}
        />
      </View>

      <Text style={styles.question}>{question.question}</Text>

      <View style={styles.options}>
        {question.options.map((option, index) => {
          const isCorrect = index === question.correctAnswer;
          return (
            <View
              key={index}
              style={[
                styles.option,
                {
                  borderColor: isCorrect ? theme.colors.success : theme.colors.border,
                  backgroundColor: isCorrect ? theme.colors.successSoft : 'transparent',
                },
              ]}
            >
              <View
                style={[
                  styles.letter,
                  { backgroundColor: isCorrect ? theme.colors.success : theme.colors.bgSunken },
                ]}
              >
                {isCorrect ? (
                  <Ionicons name="checkmark" size={13} color="#FFFFFF" />
                ) : (
                  <Text style={[styles.letterText, { color: theme.colors.textMuted }]}>
                    {String.fromCharCode(65 + index)}
                  </Text>
                )}
              </View>
              <Text
                style={[
                  styles.optionText,
                  { color: isCorrect ? theme.colors.text : theme.colors.textSecondary },
                ]}
              >
                {option}
              </Text>
            </View>
          );
        })}
      </View>

      {expanded ? (
        <View style={styles.explanation}>
          <Text style={styles.explanationLabel}>Explicação</Text>
          <Text style={styles.explanationText}>{question.explanation}</Text>
        </View>
      ) : null}

      <View style={styles.footer}>
        <Pressable onPress={() => setExpanded((value) => !value)} style={styles.reportLink}>
          <Ionicons
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={14}
            color={theme.colors.primary}
          />
          <Text style={[styles.footMeta, { color: theme.colors.primary }]}>
            {expanded ? 'Esconder explicação' : 'Ver explicação'}
          </Text>
        </Pressable>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md }}>
          {accuracy !== null ? (
            <Text style={styles.footMeta}>
              {accuracy}% em {mastery!.seen}
            </Text>
          ) : null}
          <Pressable
            onPress={onReport}
            style={styles.reportLink}
            accessibilityRole="button"
            accessibilityLabel="Reportar esta pergunta"
            hitSlop={6}
          >
            <Ionicons name="flag-outline" size={13} color={theme.colors.textMuted} />
            <Text style={styles.footMeta}>Reportar</Text>
          </Pressable>
        </View>
      </View>
    </Card>
  );
}

export default function QuestionsScreen() {
  const router = useRouter();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { gutter, wideWidth, isMedium } = useResponsive();

  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState<SubjectKey | 'all'>('all');
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('all');
  const [scope, setScope] = useState<ScopeFilter>('all');
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [mastery, setMastery] = useState<Record<string, MasteryRecord>>({});
  const [reportTarget, setReportTarget] = useState<Question | null>(null);

  useFocusEffect(
    useCallback(() => {
      Promise.all([getBookmarks(), getMastery()]).then(([b, m]) => {
        setBookmarks(b);
        setMastery(m);
      });
    }, []),
  );

  const wrongIds = useMemo(
    () =>
      new Set(
        Object.values(mastery)
          .filter((record) => !record.lastCorrect)
          .map((record) => record.questionId),
      ),
    [mastery],
  );

  const filtered = useMemo(() => {
    const query = normalise(search.trim());
    return ALL_QUESTIONS.filter((question) => {
      if (subject !== 'all' && question.subject !== subject) return false;
      if (difficulty !== 'all' && question.difficulty !== difficulty) return false;
      if (scope === 'bookmarked' && !bookmarks.includes(question.id)) return false;
      if (scope === 'wrong' && !wrongIds.has(question.id)) return false;
      if (query.length > 0) {
        const haystack = normalise(
          `${question.question} ${question.options.join(' ')} ${question.explanation}`,
        );
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [search, subject, difficulty, scope, bookmarks, wrongIds]);

  const subjectCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    ALL_QUESTIONS.forEach((question) => {
      counts[question.subject] = (counts[question.subject] ?? 0) + 1;
    });
    return counts;
  }, []);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: theme.colors.bg, paddingTop: insets.top },
        headerWrap: {
          backgroundColor: theme.colors.bgElevated,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: theme.colors.border,
          paddingBottom: theme.spacing.md,
        },
        headerInner: {
          width: '100%',
          maxWidth: wideWidth,
          alignSelf: 'center',
          paddingHorizontal: gutter,
          gap: theme.spacing.md,
        },
        titleRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.md,
          paddingTop: theme.spacing.md,
        },
        back: {
          width: 40,
          height: 40,
          borderRadius: 20,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.bgSunken,
        },
        title: { ...theme.type.h2, color: theme.colors.text, flex: 1 },
        count: { ...theme.type.caption, color: theme.colors.textMuted },
        searchRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
          paddingHorizontal: theme.spacing.md,
          borderRadius: theme.radius.md,
          backgroundColor: theme.colors.bgSunken,
          borderWidth: 1.5,
          borderColor: theme.colors.border,
          minHeight: 48,
        },
        searchInput: {
          flex: 1,
          color: theme.colors.text,
          fontFamily: theme.fontFamily.regular,
          fontSize: theme.fontSize.md,
          paddingVertical: 12,
          ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
        },
        chipRow: { flexDirection: 'row', gap: theme.spacing.sm, flexWrap: 'wrap' },
        chip: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: 8,
          borderRadius: theme.radius.full,
          borderWidth: 1.5,
          borderColor: theme.colors.border,
          minHeight: 38,
        },
        chipText: { ...theme.type.caption },
        listContent: {
          paddingHorizontal: gutter,
          paddingTop: theme.spacing.md,
          paddingBottom: insets.bottom + theme.spacing.xxl,
          gap: theme.spacing.md,
          width: '100%',
          maxWidth: wideWidth,
          alignSelf: 'center',
        },
      }),
    [theme, insets.top, insets.bottom, gutter, wideWidth],
  );

  return (
    <View style={styles.root}>
      <View style={styles.headerWrap}>
        <View style={styles.headerInner}>
          <View style={styles.titleRow}>
            <Pressable
              onPress={() => router.back()}
              style={styles.back}
              accessibilityRole="button"
              accessibilityLabel="Voltar"
            >
              <Ionicons name="arrow-back" size={20} color={theme.colors.text} />
            </Pressable>
            <Text style={styles.title}>Banco de questões</Text>
            <Text style={styles.count}>
              {filtered.length}/{ALL_QUESTIONS.length}
            </Text>
          </View>

          <View style={styles.searchRow}>
            <Ionicons name="search" size={18} color={theme.colors.textMuted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Pesquisar perguntas, respostas ou explicações…"
              placeholderTextColor={theme.colors.textMuted}
              style={styles.searchInput}
              autoCorrect={false}
              returnKeyType="search"
              accessibilityLabel="Pesquisar no banco de questões"
            />
            {search.length > 0 ? (
              <Ionicons
                name="close-circle"
                size={18}
                color={theme.colors.textMuted}
                onPress={() => setSearch('')}
                suppressHighlighting
              />
            ) : null}
          </View>

          <SegmentedControl
            options={[
              { value: 'all' as const, label: 'Todas' },
              { value: 'bookmarked' as const, label: 'Guardadas', count: bookmarks.length },
              { value: 'wrong' as const, label: 'Falhadas', count: wrongIds.size },
            ]}
            value={scope}
            onChange={setScope}
          />

          <View style={styles.chipRow}>
            <Pressable
              onPress={() => setSubject('all')}
              style={[
                styles.chip,
                {
                  borderColor: subject === 'all' ? theme.colors.primary : theme.colors.border,
                  backgroundColor: subject === 'all' ? theme.colors.primarySoft : 'transparent',
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: subject === 'all' ? theme.colors.primary : theme.colors.textMuted },
                ]}
              >
                Todas as matérias
              </Text>
            </Pressable>

            {SUBJECT_KEYS.map((key) => {
              const active = subject === key;
              const tint = theme.subject(key);
              return (
                <Pressable
                  key={key}
                  onPress={() => setSubject(active ? 'all' : key)}
                  style={[
                    styles.chip,
                    {
                      borderColor: active ? tint : theme.colors.border,
                      backgroundColor: active
                        ? theme.alpha(tint, theme.isDark ? 0.16 : 0.1)
                        : 'transparent',
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Ionicons name={SUBJECTS[key].icon as never} size={13} color={tint} />
                  <Text
                    style={[styles.chipText, { color: active ? tint : theme.colors.textMuted }]}
                  >
                    {SUBJECTS[key].name} {subjectCounts[key] ?? 0}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {isMedium ? (
            <SegmentedControl
              options={[
                { value: 'all' as const, label: 'Qualquer dificuldade' },
                { value: 'easy' as const, label: 'Fácil' },
                { value: 'medium' as const, label: 'Média' },
                { value: 'hard' as const, label: 'Difícil' },
              ]}
              value={difficulty}
              onChange={setDifficulty}
            />
          ) : null}
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={8}
        windowSize={10}
        removeClippedSubviews={Platform.OS !== 'web'}
        ListEmptyComponent={
          <EmptyState
            icon="search-outline"
            title="Nada encontrado"
            description="Nenhuma pergunta corresponde a estes filtros. Tenta outra pesquisa ou limpa os filtros."
            actionLabel="Limpar filtros"
            onAction={() => {
              setSearch('');
              setSubject('all');
              setDifficulty('all');
              setScope('all');
            }}
          />
        }
        renderItem={({ item, index }) => (
          <QuestionItem
            question={item}
            number={index + 1}
            bookmarked={bookmarks.includes(item.id)}
            mastery={mastery[item.id]}
            onToggleBookmark={async () => setBookmarks(await toggleBookmark(item.id))}
            onReport={() => setReportTarget(item)}
          />
        )}
      />

      <ReportQuestionSheet
        visible={reportTarget !== null}
        onClose={() => setReportTarget(null)}
        question={reportTarget}
      />
    </View>
  );
}
