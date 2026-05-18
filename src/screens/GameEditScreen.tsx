import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DraggableFlatList, { RenderItemParams } from 'react-native-draggable-flatlist';
import { IconGripVertical, IconTrash } from '@tabler/icons-react-native';
import { useTranslation } from 'react-i18next';
import { Player, SCORE_STEP } from '../domain/game';
import { useGame } from '../state/GameContext';
import { ScreenProps } from '../navigation/types';
import { colors, font, radius, spacing } from '../theme';
import Button from '../components/Button';
import Toggle from '../components/Toggle';

function genPlayerId(): string {
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function GameEditScreen({ navigation }: ScreenProps<'GameEdit'>) {
  const { t } = useTranslation();
  const {
    state,
    updatePlayers,
    updateTarget,
    updateAllowNegativeScores,
    updateEntryScore,
  } = useGame();
  const game = state.current;

  const [players, setPlayers] = useState<Player[]>(game?.players ?? []);
  const [targetText, setTargetText] = useState<string>(
    game ? String(game.targetScore) : '5000',
  );
  const [entryScoreText, setEntryScoreText] = useState<string>(
    game ? String(game.entryScore ?? 0) : '600',
  );
  const [allowNegativeScores, setAllowNegativeScores] = useState<boolean>(
    game?.allowNegativeScores ?? true,
  );

  const playersWithRounds = useMemo(() => {
    const set = new Set<string>();
    game?.rounds.forEach((r) => set.add(r.playerId));
    return set;
  }, [game]);

  if (!game) {
    navigation.goBack();
    return null;
  }

  const onSave = () => {
    const target = parseInt(targetText, 10);
    if (Number.isNaN(target) || target <= 0 || target % SCORE_STEP !== 0) {
      Alert.alert(t('setup.errorTargetMultiple'));
      return;
    }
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
    const entry = parseInt(entryScoreText, 10);
    if (Number.isNaN(entry) || entry < 0 || entry % SCORE_STEP !== 0) {
      Alert.alert(t('setup.errorEntryMultiple'));
      return;
    }
    updatePlayers(trimmed);
    updateTarget(target);
    updateEntryScore(entry);
    updateAllowNegativeScores(allowNegativeScores);
    navigation.goBack();
  };

  const onRemove = (id: string) => {
    if (playersWithRounds.has(id)) {
      Alert.alert(t('edit.playerHasPlayed'));
      return;
    }
    setPlayers((p) => (p.length > 2 ? p.filter((x) => x.id !== id) : p));
  };

  const onRename = (id: string, name: string) =>
    setPlayers((p) => p.map((x) => (x.id === id ? { ...x, name } : x)));

  const onAdd = () => setPlayers((p) => [...p, { id: genPlayerId(), name: '' }]);

  const renderItem = useCallback(
    ({ item, drag, isActive }: RenderItemParams<Player>) => {
      const locked = playersWithRounds.has(item.id);
      return (
        <View style={[styles.row, isActive && styles.rowActive]}>
          <Pressable onLongPress={drag} delayLongPress={120} style={styles.dragHandle}>
            <IconGripVertical color={colors.textMuted} size={22} />
          </Pressable>
          <TextInput
            style={styles.input}
            value={item.name}
            onChangeText={(text) => onRename(item.id, text)}
            placeholder={t('setup.playerNamePlaceholder')}
            placeholderTextColor={colors.textDim}
            autoCorrect={false}
            autoCapitalize="words"
          />
          <Pressable
            onPress={() => onRemove(item.id)}
            disabled={players.length <= 2 || locked}
            style={({ pressed }) => [
              styles.removeBtn,
              {
                opacity: players.length <= 2 || locked ? 0.3 : pressed ? 0.6 : 1,
              },
            ]}
          >
            <IconTrash color={colors.danger} size={20} />
          </Pressable>
        </View>
      );
    },
    [players.length, playersWithRounds, t],
  );

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <DraggableFlatList
        contentContainerStyle={styles.list}
        data={players}
        keyExtractor={(p) => p.id}
        onDragEnd={({ data }) => setPlayers(data)}
        renderItem={renderItem}
        ListFooterComponent={
          <View style={{ gap: spacing.lg, marginTop: spacing.lg }}>
            <Button
              label={t('setup.addPlayer')}
              variant="secondary"
              size="md"
              onPress={onAdd}
              style={{ alignSelf: 'flex-start' }}
            />
            <Text style={styles.sectionLabel}>{t('setup.targetScore')}</Text>
            <TextInput
              style={[styles.input, styles.targetInput]}
              keyboardType="number-pad"
              value={targetText}
              onChangeText={(txt) => setTargetText(txt.replace(/\D/g, ''))}
            />
            <Text style={styles.sectionLabel}>{t('setup.entryScore')}</Text>
            <TextInput
              style={[styles.input, styles.targetInput]}
              keyboardType="number-pad"
              value={entryScoreText}
              onChangeText={(txt) => setEntryScoreText(txt.replace(/\D/g, ''))}
            />
            <Text style={styles.entryHint}>{t('setup.entryScoreHint')}</Text>
            <Text style={styles.sectionLabel}>{t('setup.rules')}</Text>
            <Toggle
              label={t('setup.allowNegativeScores')}
              hint={t('setup.allowNegativeScoresHint')}
              value={allowNegativeScores}
              onChange={setAllowNegativeScores}
            />
          </View>
        }
      />
      <View style={styles.footer}>
        <Button
          label={t('edit.cancel')}
          variant="ghost"
          size="md"
          onPress={() => navigation.goBack()}
          style={{ flex: 1 }}
        />
        <Button
          label={t('edit.save')}
          variant="primary"
          size="md"
          onPress={onSave}
          style={{ flex: 2 }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  list: { padding: spacing.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.sm,
    minHeight: 56,
  },
  rowActive: { backgroundColor: colors.surfaceAlt },
  dragHandle: { padding: spacing.sm },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: font.body,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  removeBtn: { padding: spacing.sm },
  sectionLabel: {
    color: colors.textMuted,
    fontSize: font.small,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  targetInput: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: font.h2,
    textAlign: 'center',
  },
  entryHint: {
    color: colors.textMuted,
    fontSize: font.small,
    marginTop: -spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    padding: spacing.lg,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
