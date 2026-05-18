import React, { useLayoutEffect } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconTrash } from '@tabler/icons-react-native';
import { useTranslation } from 'react-i18next';
import { useGame } from '../state/GameContext';
import { ScreenProps } from '../navigation/types';
import { computeState } from '../domain/game';
import { colors, font, radius, spacing } from '../theme';

export default function HistoryScreen({ navigation }: ScreenProps<'History'>) {
  const { t } = useTranslation();
  const { state, clearHistory } = useGame();

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () =>
        state.history.length > 0 ? (
          <Pressable
            onPress={() =>
              Alert.alert(t('history.deleteAllConfirm'), undefined, [
                { text: t('common.cancel'), style: 'cancel' },
                {
                  text: t('history.deleteAll'),
                  style: 'destructive',
                  onPress: clearHistory,
                },
              ])
            }
            hitSlop={12}
          >
            <IconTrash color={colors.danger} size={22} />
          </Pressable>
        ) : null,
    });
  }, [navigation, state.history.length, clearHistory, t]);

  if (state.history.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <View style={styles.empty}>
          <Text style={styles.emptyText}>{t('history.empty')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <FlatList
        data={state.history}
        keyExtractor={(g) => g.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const derived = computeState(item);
          const winner = item.winnerId
            ? derived.byPlayerId[item.winnerId]?.player
            : undefined;
          const date = new Date(item.finishedAt ?? item.createdAt);
          const dateLabel = date.toLocaleDateString(undefined, {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          });
          return (
            <Pressable
              onPress={() =>
                navigation.navigate('HistoryDetail', { gameId: item.id })
              }
              style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}
            >
              <View style={styles.cardTop}>
                <Text style={styles.date}>{dateLabel}</Text>
                <Text style={styles.target}>/ {item.targetScore}</Text>
              </View>
              <Text style={styles.winner} numberOfLines={1}>
                🏆 {winner?.name ?? '—'}
              </Text>
              <Text style={styles.players} numberOfLines={1}>
                {item.players.map((p) => p.name).join(' · ')}
              </Text>
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  emptyText: { color: colors.textMuted, fontSize: font.body, textAlign: 'center' },
  list: { padding: spacing.lg, gap: spacing.sm },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.lg,
    marginBottom: spacing.sm,
    gap: spacing.xs,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between' },
  date: { color: colors.textMuted, fontSize: font.small, fontWeight: '600' },
  target: { color: colors.textDim, fontSize: font.small },
  winner: { color: colors.text, fontSize: font.h3, fontWeight: '800' },
  players: { color: colors.textMuted, fontSize: font.small },
});
