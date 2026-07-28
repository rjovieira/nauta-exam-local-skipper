/* eslint-disable react-hooks/immutability */
import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MotiView } from 'moti';
import questionsData from '@/data/questions.json';
import { Question } from '@/utils/examEngine';
import { SUBJECTS, SUBJECT_KEYS, SubjectKey, getSubjectInfo } from '@/data/subjects';
import Badge from '@/components/ui/Badge';
import Card from '@/components/ui/Card';
import { colors, spacing, fontSize, fontFamily, borderRadius } from '@/utils/theme';

const allQuestions = questionsData.questions as unknown as Question[];

const DIFFICULTY_LABELS: Record<string, { label: string; color: string }> = {
  easy: { label: 'Fácil', color: colors.teal },
  medium: { label: 'Média', color: colors.gold },
  hard: { label: 'Difícil', color: colors.coral },
};

function QuestionItem({ question, number }: { question: Question; number: number }) {
  const subjectInfo = getSubjectInfo(question.subject);
  const diffInfo = DIFFICULTY_LABELS[question.difficulty] || DIFFICULTY_LABELS.medium;

  return (
    <Card style={styles.questionCard}>
      {/* Header */}
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderLeft}>
          <Text style={styles.questionNumber}>#{number}</Text>
          <Badge
            label={subjectInfo.name}
            icon={subjectInfo.icon}
            color={subjectInfo.color}
            size="sm"
          />
        </View>
        <View style={[styles.diffBadge, { backgroundColor: `${diffInfo.color}20` }]}>
          <Text style={[styles.diffText, { color: diffInfo.color }]}>
            {diffInfo.label}
          </Text>
        </View>
      </View>

      {/* Question Text */}
      <Text style={styles.questionText}>{question.question}</Text>

      {/* Options List */}
      <View style={styles.optionsList}>
        {question.options.map((option, idx) => {
          const isCorrect = idx === question.correctAnswer;
          return (
            <View
              key={idx}
              style={[
                styles.optionRow,
                isCorrect ? styles.optionRowCorrect : styles.optionRowNormal,
              ]}
            >
              <View
                style={[
                  styles.optionLetterBadge,
                  isCorrect ? styles.optionLetterCorrect : styles.optionLetterNormal,
                ]}
              >
                {isCorrect ? (
                  <Ionicons name="checkmark" size={14} color={colors.white} />
                ) : (
                  <Text style={styles.optionLetterText}>
                    {String.fromCharCode(65 + idx)}
                  </Text>
                )}
              </View>

              <Text
                style={[
                  styles.optionText,
                  isCorrect && styles.optionTextCorrect,
                ]}
              >
                {option}
              </Text>

              {isCorrect && (
                <View style={styles.correctBadgeTag}>
                  <Text style={styles.correctBadgeTagText}>Correta</Text>
                </View>
              )}
            </View>
          );
        })}
      </View>

      {/* Explanation Box */}
      {question.explanation && question.explanation.trim() !== '' && (
        <View style={styles.explanationBox}>
          <View style={styles.explanationHeader}>
            <Ionicons name="bulb" size={18} color={colors.gold} />
            <Text style={styles.explanationTitle}>Explicação</Text>
          </View>
          <Text style={styles.explanationText}>{question.explanation}</Text>
        </View>
      )}
    </Card>
  );
}

export default function QuestionsBankScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<SubjectKey | 'all'>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');

  // Count questions per subject
  const subjectCounts = useMemo(() => {
    const counts: Record<string, number> = { all: allQuestions.length };
    SUBJECT_KEYS.forEach(k => (counts[k] = 0));
    allQuestions.forEach(q => {
      if (counts[q.subject] !== undefined) {
        counts[q.subject]++;
      }
    });
    return counts;
  }, []);

  // Filtered Questions
  const filteredQuestions = useMemo(() => {
    return allQuestions.filter(q => {
      // Filter by subject
      if (selectedSubject !== 'all' && q.subject !== selectedSubject) {
        return false;
      }
      // Filter by difficulty
      if (selectedDifficulty !== 'all' && q.difficulty !== selectedDifficulty) {
        return false;
      }
      // Filter by search query
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase().trim();
        const matchQuestion = q.question.toLowerCase().includes(query);
        const matchId = q.id.toLowerCase().includes(query);
        const matchExplanation = q.explanation ? q.explanation.toLowerCase().includes(query) : false;
        const matchOption = q.options.some(opt => opt.toLowerCase().includes(query));
        if (!matchQuestion && !matchId && !matchExplanation && !matchOption) {
          return false;
        }
      }
      return true;
    });
  }, [searchQuery, selectedSubject, selectedDifficulty]);

  const renderItem = useCallback(
    ({ item, index }: { item: Question; index: number }) => (
      <QuestionItem question={item} number={index + 1} />
    ),
    []
  );

  const keyExtractor = useCallback((item: Question) => item.id, []);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Top Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.white} />
        </Pressable>
        <View style={styles.headerTextContainer}>
          <Text style={styles.title}>Banco de Questões</Text>
          <Text style={styles.subtitle}>
            {filteredQuestions.length} de {allQuestions.length} perguntas
          </Text>
        </View>
      </View>

      {/* Search Input */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color={colors.stormLight} />
          <TextInput
            style={styles.searchInput}
            placeholder="Pesquisar pergunta, tema ou palavra-chave..."
            placeholderTextColor={colors.stormLight}
            value={searchQuery}
            onChangeText={setSearchQuery}
            clearButtonMode="while-editing"
          />
          {searchQuery !== '' && (
            <Pressable onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.stormLight} />
            </Pressable>
          )}
        </View>
      </View>

      {/* Subject Filter Bar */}
      <View style={styles.filterBarContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          <Pressable
            onPress={() => setSelectedSubject('all')}
            style={[
              styles.filterChip,
              selectedSubject === 'all' && styles.filterChipActive,
            ]}
          >
            <Text
              style={[
                styles.filterChipText,
                selectedSubject === 'all' && styles.filterChipTextActive,
              ]}
            >
              Todas ({subjectCounts.all})
            </Text>
          </Pressable>

          {SUBJECT_KEYS.map(key => {
            const subject = SUBJECTS[key];
            const isSelected = selectedSubject === key;
            const count = subjectCounts[key] || 0;
            return (
              <Pressable
                key={key}
                onPress={() => setSelectedSubject(key)}
                style={[
                  styles.filterChip,
                  isSelected && {
                    backgroundColor: `${subject.color}25`,
                    borderColor: subject.color,
                  },
                ]}
              >
                <Ionicons
                  name={subject.icon as any}
                  size={16}
                  color={isSelected ? subject.color : colors.stormLight}
                />
                <Text
                  style={[
                    styles.filterChipText,
                    isSelected && { color: subject.color },
                  ]}
                >
                  {subject.name} ({count})
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Difficulty Filter Bar */}
      <View style={styles.diffBarContainer}>
        <Pressable
          onPress={() => setSelectedDifficulty('all')}
          style={[
            styles.diffChip,
            selectedDifficulty === 'all' && styles.diffChipActive,
          ]}
        >
          <Text
            style={[
              styles.diffChipText,
              selectedDifficulty === 'all' && styles.diffChipTextActive,
            ]}
          >
            Todas Dificuldades
          </Text>
        </Pressable>
        {Object.entries(DIFFICULTY_LABELS).map(([key, info]) => {
          const isSelected = selectedDifficulty === key;
          return (
            <Pressable
              key={key}
              onPress={() => setSelectedDifficulty(key)}
              style={[
                styles.diffChip,
                isSelected && {
                  backgroundColor: `${info.color}25`,
                  borderColor: info.color,
                },
              ]}
            >
              <Text
                style={[
                  styles.diffChipText,
                  isSelected && { color: info.color },
                ]}
              >
                {info.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Questions List */}
      <FlatList
        data={filteredQuestions}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={5}
        removeClippedSubviews={true}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="search-outline" size={48} color={colors.stormLight} />
            <Text style={styles.emptyTitle}>Nenhuma pergunta encontrada</Text>
            <Text style={styles.emptySubtitle}>
              Tenta ajustar o termo de pesquisa ou os filtros de matéria.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.navy,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.whiteAlpha10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextContainer: {
    flex: 1,
  },
  title: {
    color: colors.white,
    fontFamily: fontFamily.headingBold,
    fontSize: fontSize.xl,
  },
  subtitle: {
    color: colors.whiteAlpha60,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.xs,
  },
  searchContainer: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.deepSea,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderWidth: 1,
    borderColor: colors.whiteAlpha10,
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    color: colors.white,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.md,
    padding: 0,
  },
  filterBarContainer: {
    marginBottom: spacing.xs,
  },
  filterScroll: {
    paddingHorizontal: spacing.lg,
    gap: spacing.xs,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.full,
    backgroundColor: colors.whiteAlpha10,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  filterChipActive: {
    backgroundColor: `${colors.ocean}25`,
    borderColor: colors.ocean,
  },
  filterChipText: {
    color: colors.stormLight,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.xs,
  },
  filterChipTextActive: {
    color: colors.ocean,
    fontFamily: fontFamily.semibold,
  },
  diffBarContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  diffChip: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
    backgroundColor: colors.whiteAlpha10,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  diffChipActive: {
    backgroundColor: `${colors.gold}25`,
    borderColor: colors.gold,
  },
  diffChipText: {
    color: colors.stormLight,
    fontFamily: fontFamily.regular,
    fontSize: 11,
  },
  diffChipTextActive: {
    color: colors.gold,
    fontFamily: fontFamily.medium,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  questionCard: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  questionNumber: {
    color: colors.whiteAlpha60,
    fontFamily: fontFamily.headingBold,
    fontSize: fontSize.md,
  },
  diffBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  diffText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.xs,
  },
  questionText: {
    color: colors.white,
    fontFamily: fontFamily.headingSemibold,
    fontSize: fontSize.md,
    lineHeight: fontSize.md * 1.45,
  },
  optionsList: {
    gap: spacing.xs + 2,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    gap: spacing.md,
  },
  optionRowNormal: {
    backgroundColor: colors.whiteAlpha10,
    borderColor: colors.whiteAlpha10,
  },
  optionRowCorrect: {
    backgroundColor: `${colors.teal}15`,
    borderColor: colors.teal,
  },
  optionLetterBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLetterNormal: {
    backgroundColor: colors.whiteAlpha10,
  },
  optionLetterCorrect: {
    backgroundColor: colors.teal,
  },
  optionLetterText: {
    color: colors.stormLight,
    fontFamily: fontFamily.bold,
    fontSize: fontSize.xs,
  },
  optionText: {
    flex: 1,
    color: colors.stormLight,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.sm,
    lineHeight: fontSize.sm * 1.35,
  },
  optionTextCorrect: {
    color: colors.white,
    fontFamily: fontFamily.semibold,
  },
  correctBadgeTag: {
    backgroundColor: colors.teal,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  correctBadgeTagText: {
    color: colors.white,
    fontFamily: fontFamily.bold,
    fontSize: 10,
    textTransform: 'uppercase',
  },
  explanationBox: {
    backgroundColor: `${colors.gold}10`,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: `${colors.gold}30`,
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  explanationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  explanationTitle: {
    color: colors.gold,
    fontFamily: fontFamily.headingSemibold,
    fontSize: fontSize.sm,
  },
  explanationText: {
    color: colors.sand,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.sm,
    lineHeight: fontSize.sm * 1.4,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    gap: spacing.sm,
  },
  emptyTitle: {
    color: colors.white,
    fontFamily: fontFamily.headingSemibold,
    fontSize: fontSize.lg,
  },
  emptySubtitle: {
    color: colors.whiteAlpha60,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.sm,
    textAlign: 'center',
  },
});
