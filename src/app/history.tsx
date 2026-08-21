import React, { useCallback, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';

import Screen from '@/components/ui/Screen';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import SegmentedControl from '@/components/ui/SegmentedControl';
import ResultsChart from '@/components/exam/ResultsChart';
import { clearHistory, getExamHistory } from '@/utils/storage';
import { formatTime, type ExamResult } from '@/utils/examEngine';
import { useAppTheme } from '@/theme';

type Filter = 'all' | 'real' | 'study' | 'custom' | 'drill';

const MODE_LABELS: Record<string, string> = {
  real: 'Exame Real',
  study: 'Estudo',
  custom: 'Personalizado',
  drill: 'Repetir erradas',
};

export default function HistoryScreen() {
  const router = useRouter();
  const theme = useAppTheme();

  const [history, setHistory] = useState<ExamResult[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setHistory(await getExamHistory());
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const filtered = useMemo(
    () => (filter === 'all' ? history : history.filter((entry) => entry.mode === filter)),
    [history, filter],
  );

  const options = useMemo(() => {
    const counts = history.reduce<Record<string, number>>((acc, entry) => {
      acc[entry.mode] = (acc[entry.mode] ?? 0) + 1;
      return acc;
    }, {});
    return [
      { value: 'all' as const, label: 'Todos', count: history.length },
      { value: 'real' as const, label: 'Exame', count: counts.real ?? 0 },
      { value: 'study' as const, label: 'Estudo', count: counts.study ?? 0 },
      { value: 'custom' as const, label: 'Person.', count: counts.custom ?? 0 },
      { value: 'drill' as const, label: 'Erradas', count: counts.drill ?? 0 },
    ];
  }, [history]);

  const handleClear = () => {
    const run = async () => {
      await clearHistory();
      await load();
    };
    if (Platform.OS === 'web') {
      if (window.confirm('Apagar todo o histórico deste dispositivo?')) run();
    } else {
      run();
    }
  };

  const styles = useMemo(
    () =>
      StyleSheet.create({
        header: {
          paddingTop: theme.spacing.lg,
          marginBottom: theme.spacing.lg,
          gap: theme.spacing.md,
        },
        titleRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
        back: {
          width: 40,
          height: 40,
          borderRadius: 20,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.bgSunken,
        },
        title: { ...theme.type.h1, color: theme.colors.text, flex: 1 },
        entry: { marginBottom: theme.spacing.md, gap: theme.spacing.md },
        entryTop: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
        score: {
          width: 58,
          height: 58,
          borderRadius: 18,
          alignItems: 'center',
          justifyContent: 'center',
        },
        scoreText: {
          fontFamily: theme.fontFamily.headingBold,
          fontSize: theme.fontSize.lg,
          fontVariant: ['tabular-nums'],
        },
        entryInfo: { flex: 1, gap: 4 },
        entryMode: { ...theme.type.h3, color: theme.colors.text },
        entryMeta: { ...theme.type.caption, color: theme.colors.textMuted },
        detail: {
          paddingTop: theme.spacing.md,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: theme.colors.border,
        },
      }),
    [theme],
  );

  return (
    <Screen
      width="content"
      onRefresh={async () => {
        setRefreshing(true);
        await load();
        setRefreshing(false);
      }}
      refreshing={refreshing}
    >
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Pressable
            onPress={() => router.back()}
            style={styles.back}
            accessibilityRole="button"
            accessibilityLabel="Voltar"
          >
            <Ionicons name="arrow-back" size={20} color={theme.colors.text} />
          </Pressable>
          <Text style={styles.title}>Histórico</Text>
          {history.length > 0 ? (
            <Button title="Limpar" onPress={handleClear} variant="ghost" size="sm" />
          ) : null}
        </View>
        {history.length > 0 ? (
          <SegmentedControl options={options} value={filter} onChange={setFilter} scrollable />
        ) : null}
      </View>

      {filtered.length === 0 ? (
        <EmptyState
          icon="time-outline"
          title={history.length === 0 ? 'Sem histórico' : 'Nada neste filtro'}
          description={
            history.length === 0
              ? 'Cada exame ou sessão de estudo que terminares aparece aqui, com o detalhe por matéria.'
              : 'Não há tentativas deste tipo. Experimenta outro filtro.'
          }
          actionLabel={history.length === 0 ? 'Começar' : undefined}
          onAction={history.length === 0 ? () => router.push('/(tabs)') : undefined}
        />
      ) : (
        filtered.map((entry, index) => {
          const tone = entry.passed ? theme.colors.success : theme.colors.danger;
          const isOpen = expanded === entry.id;
          return (
            <MotiView
              key={entry.id}
              from={{ opacity: 0, translateY: 12 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'timing', duration: theme.duration.base, delay: index * 40 }}
            >
              <Card
                onPress={() => setExpanded(isOpen ? null : entry.id)}
                style={styles.entry}
                accessibilityLabel={`${MODE_LABELS[entry.mode]}, ${entry.percentage} por cento`}
              >
                <View style={styles.entryTop}>
                  <View
                    style={[styles.score, { backgroundColor: theme.alpha(tone, theme.isDark ? 0.18 : 0.12) }]}
                  >
                    <Text style={[styles.scoreText, { color: tone }]}>{entry.percentage}%</Text>
                  </View>
                  <View style={styles.entryInfo}>
                    <Text style={styles.entryMode}>{MODE_LABELS[entry.mode] ?? entry.mode}</Text>
                    <Text style={styles.entryMeta}>
                      {new Date(entry.date).toLocaleDateString('pt-PT', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                    <Text style={styles.entryMeta}>
                      {entry.correctAnswers}/{entry.totalQuestions} certas ·{' '}
                      {formatTime(entry.timeSpent)}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 6 }}>
                    <Badge
                      label={entry.passed ? 'Aprovado' : 'Reprovado'}
                      icon={entry.passed ? 'checkmark-circle' : 'close-circle'}
                      color={tone}
                      size="sm"
                    />
                    <Ionicons
                      name={isOpen ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color={theme.colors.textMuted}
                    />
                  </View>
                </View>

                {isOpen ? (
                  <View style={styles.detail}>
                    <ResultsChart subjectResults={entry.subjectResults} />
                  </View>
                ) : null}
              </Card>
            </MotiView>
          );
        })
      )}
    </Screen>
  );
}
