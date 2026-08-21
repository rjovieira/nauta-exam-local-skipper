import React, { useCallback, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import Screen from '@/components/ui/Screen';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Avatar from '@/components/ui/Avatar';
import SectionHeader from '@/components/ui/SectionHeader';
import SegmentedControl from '@/components/ui/SegmentedControl';
import ProviderButton from '@/components/auth/ProviderButton';
import { useAuth } from '@/contexts/AuthContext';
import { useAppTheme, useThemeContext, type ThemeMode } from '@/theme';
import { useResponsive } from '@/hooks/use-responsive';
import { syncAll } from '@/services/sync';
import { REPORT_REASONS } from '@/services/reports';
import {
  clearAllLocalData,
  getExamHistory,
  getReports,
  getSettings,
  saveSettings,
  type AppSettings,
  type QuestionReport,
} from '@/utils/storage';
import { OVERALL_MIN_PASS } from '@/data/subjects';

const THEME_OPTIONS: { value: ThemeMode; label: string }[] = [
  { value: 'system', label: 'Sistema' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
];

/** Cross-platform confirm — RN's Alert does nothing on web. */
function confirmAction(title: string, message: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Confirmar', style: 'destructive', onPress: onConfirm },
  ]);
}

export default function AccountScreen() {
  const router = useRouter();
  const theme = useAppTheme();
  const { mode, setMode } = useThemeContext();
  const { isMedium } = useResponsive();
  const {
    profile,
    user,
    cloudConfigured,
    cloudActive,
    signIn,
    signOut,
    signingIn,
    error,
    clearError,
  } = useAuth();

  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [reports, setReports] = useState<QuestionReport[]>([]);
  const [attempts, setAttempts] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [syncNote, setSyncNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [loadedSettings, loadedReports, history] = await Promise.all([
      getSettings(),
      getReports(),
      getExamHistory(),
    ]);
    setSettings(loadedSettings);
    setReports(loadedReports);
    setAttempts(history.length);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const update = async (patch: Partial<AppSettings>) => {
    const next = await saveSettings(patch);
    setSettings(next);
  };

  const handleSync = async () => {
    if (!user) return;
    setSyncing(true);
    setSyncNote(null);
    const outcome = await syncAll(user.id);
    setSyncing(false);
    setSyncNote(
      outcome.error
        ? `Falhou: ${outcome.error}`
        : `Sincronizado · ${outcome.pushed} enviadas, ${Math.max(0, outcome.pulled)} recebidas`,
    );
    await load();
  };

  const pendingReports = reports.filter((report) => report.status !== 'synced').length;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        header: { paddingTop: theme.spacing.lg, marginBottom: theme.spacing.lg },
        title: { ...theme.type.h1, color: theme.colors.text },
        profileCard: { gap: theme.spacing.lg, marginBottom: theme.spacing.xl },
        profileRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
        profileText: { flex: 1, gap: 3 },
        name: { ...theme.type.h2, color: theme.colors.text },
        email: { ...theme.type.bodySm, color: theme.colors.textMuted },
        signInBlock: { gap: theme.spacing.sm },
        signInCopy: {
          ...theme.type.bodySm,
          color: theme.colors.textSecondary,
          marginBottom: theme.spacing.xs,
        },
        providerRow: {
          gap: theme.spacing.sm,
          flexDirection: isMedium ? 'row' : 'column',
        },
        providerItem: isMedium ? { flex: 1 } : { width: '100%' },
        errorBox: {
          flexDirection: 'row',
          gap: theme.spacing.sm,
          padding: theme.spacing.md,
          borderRadius: theme.radius.md,
          backgroundColor: theme.colors.dangerSoft,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: theme.colors.danger,
        },
        errorText: { ...theme.type.caption, color: theme.colors.text, flex: 1 },
        notice: {
          flexDirection: 'row',
          gap: theme.spacing.sm,
          alignItems: 'flex-start',
          padding: theme.spacing.md,
          borderRadius: theme.radius.md,
          backgroundColor: theme.colors.bgSunken,
        },
        noticeText: { ...theme.type.caption, color: theme.colors.textSecondary, flex: 1 },
        syncRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.md,
          justifyContent: 'space-between',
        },
        syncNote: { ...theme.type.caption, color: theme.colors.textMuted },
        card: { marginBottom: theme.spacing.xl },
        settingRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.md,
          paddingVertical: theme.spacing.md,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: theme.colors.border,
          minHeight: 60,
        },
        settingLast: { borderBottomWidth: 0 },
        settingText: { flex: 1, gap: 2 },
        settingLabel: { ...theme.type.label, color: theme.colors.text },
        settingHint: { ...theme.type.caption, color: theme.colors.textMuted },
        themeBlock: { gap: theme.spacing.md, marginBottom: theme.spacing.xl },
        goalRow: { flexDirection: 'row', gap: theme.spacing.sm, alignItems: 'center' },
        goalChip: {
          paddingHorizontal: theme.spacing.md,
          paddingVertical: 8,
          borderRadius: theme.radius.full,
          borderWidth: 1.5,
          minHeight: 40,
          justifyContent: 'center',
        },
        goalChipText: { ...theme.type.label },
        reportRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.md,
          paddingVertical: theme.spacing.md,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: theme.colors.border,
        },
        reportText: { flex: 1, gap: 2 },
        reportReason: { ...theme.type.label, color: theme.colors.text },
        reportMeta: { ...theme.type.caption, color: theme.colors.textMuted },
        infoCard: { gap: theme.spacing.md, marginBottom: theme.spacing.xl },
        infoRow: { flexDirection: 'row', gap: theme.spacing.md },
        infoText: { flex: 1, gap: 3 },
        infoTitle: { ...theme.type.label, color: theme.colors.text },
        infoBody: { ...theme.type.bodySm, color: theme.colors.textSecondary },
        disclaimer: {
          ...theme.type.caption,
          color: theme.colors.textMuted,
          textAlign: 'center',
          marginTop: theme.spacing.lg,
          marginBottom: theme.spacing.xl,
        },
      }),
    [theme, isMedium],
  );

  return (
    <Screen width="content">
      <View style={styles.header}>
        <Text style={styles.title}>Conta</Text>
      </View>

      <Card style={styles.profileCard}>
        <View style={styles.profileRow}>
          <Avatar name={profile?.displayName ?? 'Navegador'} uri={profile?.avatarUrl} size={56} />
          <View style={styles.profileText}>
            <Text style={styles.name}>{profile?.displayName ?? 'Navegador'}</Text>
            <Text style={styles.email}>
              {profile?.email ?? `${attempts} ${attempts === 1 ? 'tentativa guardada' : 'tentativas guardadas'} neste dispositivo`}
            </Text>
          </View>
          <Badge
            label={cloudActive ? 'Na nuvem' : 'Local'}
            icon={cloudActive ? 'cloud-done-outline' : 'phone-portrait-outline'}
            color={cloudActive ? theme.colors.success : theme.colors.textMuted}
            size="sm"
          />
        </View>

        {error ? (
          <Pressable onPress={clearError} style={styles.errorBox}>
            <Ionicons name="alert-circle" size={18} color={theme.colors.danger} />
            <Text style={styles.errorText}>{error}</Text>
            <Ionicons name="close" size={16} color={theme.colors.textMuted} />
          </Pressable>
        ) : null}

        {user ? (
          <>
            <View style={styles.syncRow}>
              <Text style={styles.syncNote}>
                {syncNote ?? 'Os teus resultados sincronizam entre dispositivos.'}
              </Text>
              <Button
                title="Sincronizar"
                onPress={handleSync}
                variant="subtle"
                size="sm"
                loading={syncing}
              />
            </View>
            <Button title="Terminar sessão" onPress={signOut} variant="ghost" fullWidth />
          </>
        ) : (
          <View style={styles.signInBlock}>
            <Text style={styles.signInCopy}>
              Entra para guardares o teu histórico e evolução na nuvem e continuares em qualquer
              dispositivo.
            </Text>
            <View style={styles.providerRow}>
              <View style={styles.providerItem}>
                <ProviderButton
                  provider="google"
                  onPress={() => signIn('google')}
                  loading={signingIn === 'google'}
                  disabled={signingIn !== null}
                />
              </View>
              <View style={styles.providerItem}>
                <ProviderButton
                  provider="azure"
                  onPress={() => signIn('azure')}
                  loading={signingIn === 'azure'}
                  disabled={signingIn !== null}
                />
              </View>
            </View>
            {!cloudConfigured ? (
              <View style={styles.notice}>
                <Ionicons name="information-circle-outline" size={17} color={theme.colors.textMuted} />
                <Text style={styles.noticeText}>
                  A sincronização na nuvem ainda não está configurada nesta instalação. Tudo
                  funciona normalmente — os teus dados ficam guardados apenas neste dispositivo.
                </Text>
              </View>
            ) : null}
          </View>
        )}
      </Card>

      <View style={styles.themeBlock}>
        <SectionHeader title="Aspeto" subtitle="Tema da aplicação" />
        <SegmentedControl options={THEME_OPTIONS} value={mode} onChange={setMode} />
      </View>

      <SectionHeader title="Preferências" />
      <Card style={styles.card} padded={false}>
        <View style={{ paddingHorizontal: theme.spacing.lg }}>
          <View style={styles.settingRow}>
            <View style={styles.settingText}>
              <Text style={styles.settingLabel}>Priorizar perguntas falhadas</Text>
              <Text style={styles.settingHint}>
                Nos modos de estudo, mostra primeiro o que ainda não dominas
              </Text>
            </View>
            <Switch
              value={settings?.prioritiseWeakQuestions ?? true}
              onValueChange={(value) => update({ prioritiseWeakQuestions: value })}
              trackColor={{ true: theme.colors.primary, false: theme.colors.bgSunken }}
            />
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingText}>
              <Text style={styles.settingLabel}>Feedback imediato</Text>
              <Text style={styles.settingHint}>Mostra a explicação logo após responderes</Text>
            </View>
            <Switch
              value={settings?.instantFeedback ?? true}
              onValueChange={(value) => update({ instantFeedback: value })}
              trackColor={{ true: theme.colors.primary, false: theme.colors.bgSunken }}
            />
          </View>

          <View style={[styles.settingRow, styles.settingLast]}>
            <View style={styles.settingText}>
              <Text style={styles.settingLabel}>Meta diária</Text>
              <Text style={styles.settingHint}>Perguntas por dia para manteres a sequência</Text>
            </View>
            <View style={styles.goalRow}>
              {[10, 20, 40].map((goal) => {
                const active = (settings?.dailyGoal ?? 20) === goal;
                return (
                  <Pressable
                    key={goal}
                    onPress={() => update({ dailyGoal: goal })}
                    style={[
                      styles.goalChip,
                      {
                        borderColor: active ? theme.colors.primary : theme.colors.border,
                        backgroundColor: active ? theme.colors.primarySoft : 'transparent',
                      },
                    ]}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                  >
                    <Text
                      style={[
                        styles.goalChipText,
                        { color: active ? theme.colors.primary : theme.colors.textMuted },
                      ]}
                    >
                      {goal}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </Card>

      <SectionHeader
        title="Reportes"
        subtitle={
          reports.length === 0
            ? 'Ainda não reportaste nenhuma pergunta'
            : `${reports.length} ${reports.length === 1 ? 'reporte' : 'reportes'}${pendingReports > 0 ? ` · ${pendingReports} por enviar` : ''}`
        }
      />
      {reports.length > 0 ? (
        <Card style={styles.card} padded={false}>
          <View style={{ paddingHorizontal: theme.spacing.lg }}>
            {reports.slice(0, 6).map((report, index) => {
              const reason = REPORT_REASONS.find((option) => option.value === report.reason);
              const tone =
                report.status === 'synced'
                  ? theme.colors.success
                  : report.status === 'failed'
                    ? theme.colors.danger
                    : theme.colors.textMuted;
              return (
                <View
                  key={report.id}
                  style={[
                    styles.reportRow,
                    index === Math.min(reports.length, 6) - 1 && { borderBottomWidth: 0 },
                  ]}
                >
                  <Ionicons
                    name={
                      report.status === 'synced'
                        ? 'cloud-done-outline'
                        : report.status === 'failed'
                          ? 'alert-circle-outline'
                          : 'time-outline'
                    }
                    size={18}
                    color={tone}
                  />
                  <View style={styles.reportText}>
                    <Text style={styles.reportReason}>{reason?.label ?? report.reason}</Text>
                    <Text style={styles.reportMeta}>
                      {report.questionId} ·{' '}
                      {new Date(report.createdAt).toLocaleDateString('pt-PT', {
                        day: '2-digit',
                        month: 'short',
                      })}
                      {report.status === 'pending' ? ' · na fila' : ''}
                      {report.status === 'failed' ? ' · falhou, tenta sincronizar' : ''}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </Card>
      ) : null}

      <SectionHeader title="Sobre o exame" />
      <Card style={styles.infoCard}>
        <View style={styles.infoRow}>
          <Ionicons name="information-circle-outline" size={20} color={theme.colors.primary} />
          <View style={styles.infoText}>
            <Text style={styles.infoTitle}>Estrutura</Text>
            <Text style={styles.infoBody}>
              Prova teórica escrita com duração máxima de 180 minutos. A aprovação exige pontuação
              global de pelo menos {OVERALL_MIN_PASS}%, com mínimos próprios por matéria (RIEAM e
              Navegação: 75%).
            </Text>
          </View>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="navigate-outline" size={20} color={theme.colors.info} />
          <View style={styles.infoText}>
            <Text style={styles.infoTitle}>Habilitação</Text>
            <Text style={styles.infoBody}>
              Permite comandar embarcações de recreio até 6 milhas da costa e 25 milhas de um porto
              de abrigo, em navegação diurna e noturna.
            </Text>
          </View>
        </View>
      </Card>

      <SectionHeader title="Dados" />
      <Card style={styles.card}>
        <Button
          title="Ver histórico completo"
          onPress={() => router.push('/history')}
          variant="subtle"
          fullWidth
        />
        <View style={{ height: theme.spacing.sm }} />
        <Button
          title="Apagar dados locais"
          onPress={() =>
            confirmAction(
              'Apagar dados locais',
              'Isto remove o histórico, marcadores e reportes guardados neste dispositivo. Os dados já sincronizados na tua conta não são afetados.',
              async () => {
                await clearAllLocalData();
                await load();
              },
            )
          }
          variant="ghost"
          fullWidth
          textStyle={{ color: theme.colors.danger }}
        />
      </Card>

      <Text style={styles.disclaimer}>
        Carta de Patrão Local · versão 1.0.0{'\n'}
        Recurso de estudo não afiliado à DGRM. As perguntas são ilustrativas e podem não refletir o
        exame oficial.
      </Text>
    </Screen>
  );
}
