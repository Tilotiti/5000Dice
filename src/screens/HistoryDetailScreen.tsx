import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useGame } from '../state/GameContext';
import { ScreenProps } from '../navigation/types';
import { computeState } from '../domain/game';
import { colors, font, radius, spacing } from '../theme';

export default function HistoryDetailScreen({
  route,
  navigation,
}: ScreenProps<'HistoryDetail'>) {
  const { t } = useTranslation();
  const { state } = useGame();
  const game = useMemo(
    () => state.history.find((g) => g.id === route.params.gameId),
    [state.history, route.params.gameId],
  );

  if (!game) {
    navigation.goBack();
    return null;
  }

  const derived = computeState(game);
  const winnerName = game.winnerId
    ? derived.byPlayerId[game.winnerId]?.player.name
    : '—';
  const sorted = [...game.players]
    .map((p) => ({ player: p, score: derived.byPlayerId[p.id]?.score ?? 0 }))
    .sort((a, b) => b.score - a.score);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.winnerLine}>🏆 {winnerName}</Text>
        <Text style={styles.target}>{game.targetScore}</Text>
        <Text style={styles.section}>{t('end.finalScores')}</Text>
        <View style={styles.scoreboard}>
          {sorted.map((row, idx) => (
            <View key={row.player.id} style={styles.row}>
              <Text style={styles.rank}>{idx + 1}</Text>
              <Text style={styles.name} numberOfLines={1}>
                {row.player.name}
              </Text>
              <Text style={[styles.score, idx === 0 && { color: colors.win }]}>
                {row.score}
              </Text>
            </View>
          ))}
        </View>
        <Text style={styles.section}>
          {t('history.rounds')} · {game.rounds.length}
        </Text>
        <View style={styles.rounds}>
          {game.rounds.map((r, i) => {
            const playerName =
              derived.byPlayerId[r.playerId]?.player.name ?? r.playerId;
            const label =
              r.type === 'score'
                ? `+${r.points}`
                : r.type === 'fail'
                  ? t('game.fail')
                  : t('game.penalty');
            const colorStyle =
              r.type === 'score'
                ? { color: colors.success }
                : r.type === 'penalty'
                  ? { color: colors.danger }
                  : { color: colors.warning };
            return (
              <View key={i} style={styles.roundRow}>
                <Text style={styles.roundIdx}>{i + 1}.</Text>
                <Text style={styles.roundName}>{playerName}</Text>
                <Text style={[styles.roundLabel, colorStyle]}>{label}</Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, gap: spacing.md },
  winnerLine: {
    color: colors.text,
    fontSize: font.h1,
    fontWeight: '900',
    textAlign: 'center',
  },
  target: {
    color: colors.textMuted,
    fontSize: font.body,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  section: {
    color: colors.textMuted,
    fontSize: font.small,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: spacing.md,
  },
  scoreboard: { gap: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.md,
  },
  rank: { color: colors.textMuted, fontSize: font.h3, fontWeight: '900', width: 24 },
  name: { color: colors.text, fontSize: font.h3, fontWeight: '700', flex: 1 },
  score: { color: colors.text, fontSize: font.h2, fontWeight: '900' },
  rounds: { gap: 2 },
  roundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    gap: spacing.md,
  },
  roundIdx: { color: colors.textDim, fontSize: font.small, width: 32 },
  roundName: { color: colors.text, fontSize: font.body, flex: 1 },
  roundLabel: { fontSize: font.body, fontWeight: '700' },
});
