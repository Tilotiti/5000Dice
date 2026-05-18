import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DraggableFlatList, { RenderItemParams } from 'react-native-draggable-flatlist';
import { IconGripVertical, IconTrash, IconPlus } from '@tabler/icons-react-native';
import { useTranslation } from 'react-i18next';
import {
  Player,
  DEFAULT_TARGET,
  DEFAULT_ENTRY_SCORE,
  SCORE_STEP,
} from '../domain/game';
import { useGame } from '../state/GameContext';
import { ScreenProps } from '../navigation/types';
import { colors, font, radius, spacing } from '../theme';
import Button from '../components/Button';
import Toggle from '../components/Toggle';

const PRESETS = [3000, 5000, 10000];

function genPlayerId(): string {
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function SetupScreen({ navigation }: ScreenProps<'Setup'>) {
  const { t } = useTranslation();
  const { state, createGame } = useGame();

  const [players, setPlayers] = useState<Player[]>(() => {
    if (state.lastPlayers && state.lastPlayers.length >= 2) {
      // Fresh ids so the new game doesn't reuse the same player objects identity-wise
      return state.lastPlayers.map((p) => ({
        id: genPlayerId(),
        name: p.name,
      }));
    }
    return [
      { id: genPlayerId(), name: '' },
      { id: genPlayerId(), name: '' },
    ];
  });
  const [target, setTarget] = useState<number>(DEFAULT_TARGET);
  const [customTarget, setCustomTarget] = useState<string>('');
  const [entryScore, setEntryScore] = useState<number>(DEFAULT_ENTRY_SCORE);
  const [entryScoreText, setEntryScoreText] = useState<string>(
    String(DEFAULT_ENTRY_SCORE),
  );
  const [allowNegativeScores, setAllowNegativeScores] = useState<boolean>(true);

  const onAdd = () => setPlayers((p) => [...p, { id: genPlayerId(), name: '' }]);
  const onRemove = (id: string) =>
    setPlayers((p) => (p.length > 2 ? p.filter((x) => x.id !== id) : p));
  const onRename = (id: string, name: string) =>
    setPlayers((p) => p.map((x) => (x.id === id ? { ...x, name } : x)));

  const onStart = useCallback(() => {
    Keyboard.dismiss();
    const trimmed = players.map((p) => ({ ...p, name: p.name.trim() }));
    if (trimmed.length < 2) {
      Alert.alert(t('setup.errorMinPlayers'));
      return;
    }
    if (trimmed.some((p) => !p.name)) {
      Alert.alert(t('setup.errorEmptyName'));
      return;
    }
    const names = trimmed.map((p) => p.name.toLowerCase());
    if (new Set(names).size !== names.length) {
      Alert.alert(t('setup.errorDuplicateName'));
      return;
    }
    if (target % SCORE_STEP !== 0 || target <= 0) {
      Alert.alert(t('setup.errorTargetMultiple'));
      return;
    }
    if (entryScore < 0 || entryScore % SCORE_STEP !== 0) {
      Alert.alert(t('setup.errorEntryMultiple'));
      return;
    }
    createGame(trimmed, target, entryScore, allowNegativeScores);
    navigation.replace('Game');
  }, [
    players,
    target,
    entryScore,
    allowNegativeScores,
    createGame,
    navigation,
    t,
  ]);

  const renderItem = useCallback(
    ({ item, drag, isActive }: RenderItemParams<Player>) => (
      <View style={[styles.row, isActive && styles.rowActive]}>
        <Pressable
          onLongPress={drag}
          delayLongPress={120}
          style={styles.dragHandle}
          accessibilityLabel={t('setup.dragHint')}
        >
          <IconGripVertical color={colors.textMuted} size={22} />
        </Pressable>
        <TextInput
          style={styles.input}
          placeholder={t('setup.playerNamePlaceholder')}
          placeholderTextColor={colors.textDim}
          value={item.name}
          onChangeText={(text) => onRename(item.id, text)}
          autoCorrect={false}
          autoCapitalize="words"
          returnKeyType="done"
        />
        <Pressable
          onPress={() => onRemove(item.id)}
          disabled={players.length <= 2}
          style={({ pressed }) => [
            styles.removeBtn,
            { opacity: players.length <= 2 ? 0.3 : pressed ? 0.6 : 1 },
          ]}
          accessibilityLabel={t('setup.remove')}
        >
          <IconTrash color={colors.danger} size={20} />
        </Pressable>
      </View>
    ),
    [players.length, t],
  );

  const selectedPreset = useMemo(
    () => (PRESETS.includes(target) ? target : null),
    [target],
  );

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <DraggableFlatList
        contentContainerStyle={styles.list}
        data={players}
        keyExtractor={(p) => p.id}
        onDragEnd={({ data }) => setPlayers(data)}
        renderItem={renderItem}
        ListHeaderComponent={
          <Text style={styles.sectionLabel}>{t('setup.players')}</Text>
        }
        ListFooterComponent={
          <View style={{ gap: spacing.lg }}>
            <Button
              label={t('setup.addPlayer')}
              variant="secondary"
              size="md"
              onPress={onAdd}
              style={{ alignSelf: 'flex-start' }}
            />
            <Text style={styles.sectionLabel}>{t('setup.targetScore')}</Text>
            <View style={styles.presetsRow}>
              {PRESETS.map((preset) => (
                <Pressable
                  key={preset}
                  onPress={() => {
                    setTarget(preset);
                    setCustomTarget('');
                  }}
                  style={[
                    styles.presetChip,
                    selectedPreset === preset && styles.presetChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.presetText,
                      selectedPreset === preset && styles.presetTextActive,
                    ]}
                  >
                    {preset}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.customRow}>
              <Text style={styles.customLabel}>{t('setup.customTarget')}</Text>
              <TextInput
                style={[styles.input, styles.customInput]}
                keyboardType="number-pad"
                placeholder="5000"
                placeholderTextColor={colors.textDim}
                value={customTarget}
                onChangeText={(txt) => {
                  const cleaned = txt.replace(/\D/g, '');
                  setCustomTarget(cleaned);
                  const n = parseInt(cleaned, 10);
                  if (!Number.isNaN(n)) setTarget(n);
                }}
              />
            </View>
            <Text style={styles.sectionLabel}>{t('setup.rules')}</Text>
            <View style={styles.settingCard}>
              <View style={styles.settingTextCol}>
                <Text style={styles.settingLabel}>
                  {t('setup.entryScore')}
                </Text>
                <Text style={styles.settingHint}>
                  {t('setup.entryScoreHint')}
                </Text>
              </View>
              <TextInput
                style={styles.settingInput}
                keyboardType="number-pad"
                value={entryScoreText}
                onChangeText={(txt) => {
                  const cleaned = txt.replace(/\D/g, '');
                  setEntryScoreText(cleaned);
                  const n = parseInt(cleaned, 10);
                  setEntryScore(Number.isNaN(n) ? 0 : n);
                }}
              />
            </View>
            <Toggle
              label={t('setup.allowNegativeScores')}
              hint={t('setup.allowNegativeScoresHint')}
              value={allowNegativeScores}
              onChange={setAllowNegativeScores}
            />
          </View>
        }
        ListFooterComponentStyle={{ marginTop: spacing.xl }}
      />
      <View style={styles.footer}>
        <Button label={t('setup.start')} size="lg" variant="primary" onPress={onStart} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  list: { padding: spacing.lg, gap: spacing.sm },
  sectionLabel: {
    color: colors.textMuted,
    fontSize: font.small,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.sm,
    minHeight: 56,
  },
  rowActive: {
    backgroundColor: colors.surfaceAlt,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  dragHandle: { padding: spacing.sm },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: font.body,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  removeBtn: { padding: spacing.sm },
  presetsRow: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  presetChip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  presetChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  presetText: { color: colors.text, fontSize: font.body, fontWeight: '600' },
  presetTextActive: { color: '#fff' },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  settingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.md,
  },
  settingTextCol: { flex: 1, gap: 2 },
  settingLabel: { color: colors.text, fontSize: font.body, fontWeight: '600' },
  settingHint: { color: colors.textMuted, fontSize: font.small },
  settingInput: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minWidth: 80,
    textAlign: 'center',
    color: colors.text,
    fontSize: font.h3,
    fontWeight: '700',
  },
  customLabel: { color: colors.textMuted, fontSize: font.body },
  customInput: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minWidth: 120,
    textAlign: 'right',
  },
  footer: {
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
