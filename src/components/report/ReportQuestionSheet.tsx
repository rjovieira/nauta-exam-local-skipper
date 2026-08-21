import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import Sheet from '@/components/ui/Sheet';
import Button from '@/components/ui/Button';
import { useAppTheme } from '@/theme';
import { useAuth } from '@/contexts/AuthContext';
import { REPORT_REASONS, submitReport } from '@/services/reports';
import type { Question } from '@/utils/examEngine';
import type { ReportReason } from '@/utils/storage';

interface ReportQuestionSheetProps {
  visible: boolean;
  onClose: () => void;
  question: Pick<Question, 'id' | 'subject' | 'question'> | null;
}

type Phase = 'form' | 'sending' | 'done';

export default function ReportQuestionSheet({
  visible,
  onClose,
  question,
}: ReportQuestionSheetProps) {
  const theme = useAppTheme();
  const { user, cloudConfigured } = useAuth();

  const [reason, setReason] = useState<ReportReason | null>(null);
  const [comment, setComment] = useState('');
  const [phase, setPhase] = useState<Phase>('form');
  const [queuedOnly, setQueuedOnly] = useState(false);

  // Reset whenever the sheet opens on a different question. Adjusting state
  // during render is the supported pattern here — an effect would cause a
  // second render pass with stale form contents visible in between.
  const openKey = visible ? (question?.id ?? 'none') : null;
  const [lastOpenKey, setLastOpenKey] = useState<string | null>(null);
  if (openKey !== lastOpenKey) {
    setLastOpenKey(openKey);
    setReason(null);
    setComment('');
    setPhase('form');
    setQueuedOnly(false);
  }

  const styles = useMemo(
    () =>
      StyleSheet.create({
        questionPreview: {
          padding: theme.spacing.md,
          borderRadius: theme.radius.md,
          backgroundColor: theme.colors.bgSunken,
          marginBottom: theme.spacing.lg,
        },
        previewLabel: { ...theme.type.overline, color: theme.colors.textMuted, marginBottom: 4 },
        previewText: { ...theme.type.bodySm, color: theme.colors.textSecondary },
        reasons: { gap: theme.spacing.sm, marginBottom: theme.spacing.lg },
        reason: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.md,
          padding: theme.spacing.md,
          borderRadius: theme.radius.md,
          borderWidth: 1.5,
          borderColor: theme.colors.border,
          backgroundColor: theme.colors.surface,
          minHeight: 56,
        },
        reasonActive: {
          borderColor: theme.colors.primary,
          backgroundColor: theme.colors.primarySoft,
        },
        radio: {
          width: 20,
          height: 20,
          borderRadius: 10,
          borderWidth: 2,
          borderColor: theme.colors.borderStrong,
          alignItems: 'center',
          justifyContent: 'center',
        },
        radioActive: { borderColor: theme.colors.primary },
        radioDot: {
          width: 10,
          height: 10,
          borderRadius: 5,
          backgroundColor: theme.colors.primary,
        },
        reasonText: { flex: 1, gap: 2 },
        reasonLabel: { ...theme.type.label, color: theme.colors.text },
        reasonHint: { ...theme.type.caption, color: theme.colors.textMuted },
        inputLabel: { ...theme.type.label, color: theme.colors.text, marginBottom: theme.spacing.sm },
        input: {
          minHeight: 96,
          borderRadius: theme.radius.md,
          borderWidth: 1.5,
          borderColor: theme.colors.border,
          backgroundColor: theme.colors.bgSunken,
          padding: theme.spacing.md,
          color: theme.colors.text,
          fontFamily: theme.fontFamily.regular,
          fontSize: theme.fontSize.md,
          textAlignVertical: 'top',
        },
        note: {
          ...theme.type.caption,
          color: theme.colors.textMuted,
          marginTop: theme.spacing.sm,
          marginBottom: theme.spacing.lg,
        },
        success: { alignItems: 'center', gap: theme.spacing.md, paddingVertical: theme.spacing.xl },
        successIcon: {
          width: 64,
          height: 64,
          borderRadius: 32,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.successSoft,
        },
        successTitle: { ...theme.type.h3, color: theme.colors.text, textAlign: 'center' },
        successBody: {
          ...theme.type.bodySm,
          color: theme.colors.textMuted,
          textAlign: 'center',
          maxWidth: 320,
        },
      }),
    [theme],
  );

  const handleSubmit = async () => {
    if (!question || !reason) return;
    setPhase('sending');
    const saved = await submitReport({ question, reason, comment }, user?.id ?? null);
    // Anything not confirmed by the backend stays queued on the device.
    setQueuedOnly(saved.status !== 'synced');
    setPhase('done');
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={phase === 'done' ? 'Obrigado!' : 'Reportar pergunta'}
      subtitle={
        phase === 'done'
          ? undefined
          : 'Encontraste algo errado? Diz-nos o que é para podermos corrigir.'
      }
      footer={
        phase === 'done' ? (
          <Button title="Fechar" onPress={onClose} fullWidth />
        ) : (
          <>
            <Button
              title="Enviar reporte"
              onPress={handleSubmit}
              disabled={!reason}
              loading={phase === 'sending'}
              fullWidth
            />
            <Button title="Cancelar" onPress={onClose} variant="ghost" fullWidth />
          </>
        )
      }
    >
      {phase === 'done' ? (
        <View style={styles.success}>
          <View style={styles.successIcon}>
            <Ionicons name="checkmark-circle" size={36} color={theme.colors.success} />
          </View>
          <Text style={styles.successTitle}>Reporte registado</Text>
          <Text style={styles.successBody}>
            {queuedOnly
              ? 'Ficou guardado neste dispositivo e será enviado automaticamente assim que houver ligação.'
              : 'Recebemos o teu reporte e vamos rever esta pergunta. Obrigado por ajudares a melhorar o banco de questões.'}
          </Text>
        </View>
      ) : (
        <>
          {question ? (
            <View style={styles.questionPreview}>
              <Text style={styles.previewLabel}>Pergunta {question.id}</Text>
              <Text style={styles.previewText} numberOfLines={3}>
                {question.question}
              </Text>
            </View>
          ) : null}

          <View style={styles.reasons}>
            {REPORT_REASONS.map((option) => {
              const active = reason === option.value;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => setReason(option.value)}
                  style={[styles.reason, active && styles.reasonActive]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                >
                  <View style={[styles.radio, active && styles.radioActive]}>
                    {active ? <View style={styles.radioDot} /> : null}
                  </View>
                  <View style={styles.reasonText}>
                    <Text style={styles.reasonLabel}>{option.label}</Text>
                    <Text style={styles.reasonHint}>{option.hint}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.inputLabel}>Detalhes (opcional)</Text>
          <TextInput
            value={comment}
            onChangeText={setComment}
            placeholder="Descreve o problema, ou indica qual devia ser a resposta correta…"
            placeholderTextColor={theme.colors.textMuted}
            multiline
            style={styles.input}
            maxLength={800}
          />
          <Text style={styles.note}>
            {cloudConfigured
              ? 'O reporte inclui o identificador da pergunta. Não recolhemos mais nada.'
              : 'A sincronização não está configurada nesta instalação — o reporte fica guardado no dispositivo e pode ser exportado nas Definições.'}
          </Text>
        </>
      )}
    </Sheet>
  );
}
