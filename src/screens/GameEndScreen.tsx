import React, { useEffect, useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { useGame } from '../state/GameContext';
import { ScreenProps } from '../navigation/types';
import { computeState, reorderForWinner } from '../domain/game';
import { colors, font, radius, spacing } from '../theme';
import Button from '../components/Button';
import Confetti from '../components/Confetti';

const MEDALS = ['🥇', '🥈', '🥉'];

export default function GameEndScreen({ navigation }: ScreenProps<'GameEnd'>) {
  const { t } = useTranslation();
  const { state, createGame, archiveCurrent } = useGame();

  const finished = useMemo(
    () => state.current ?? state.history[0],
    [state.current, state.history],
  );

  // Trophy pulse animation
  const trophyScale = useSharedValue(0);
  const trophyRotate = useSharedValue(-20);

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    trophyScale.value = withSequence(
      withSpring(1.2, { damping: 6, stiffness: 120 }),
      withSpring(1, { damping: 8 }),
    );
    trophyRotate.value = withSequence(
      withTiming(15, { duration: 250, easing: Easing.out(Easing.quad) }),
      withTiming(-10, { duration: 250 }),
      withTiming(0, { duration: 200 }),
    );
    // Continuous gentle bounce
    setTimeout(() => {
      trophyScale.value = withRepeat(
        withSequence(
          withTiming(1.06, { duration: 700, easing: Easing.inOut(Easing.quad) }),
          withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }),
        ),
        -1,
        false,
      );
    }, 900);
  }, []);

  const trophyStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: trophyScale.value },
      { rotate: `${trophyRotate.value}deg` },
    ],
  }));

  if (!finished) {
    navigation.replace('Home');
    return null;
  }

  const derived = computeState(finished);
  const winner = finished.winnerId
    ? derived.byPlayerId[finished.winnerId]?.player
    : undefined;

  const sorted = [...finished.players]
    .map((p) => ({ player: p, score: derived.byPlayerId[p.id]?.score ?? 0 }))
    .sort((a, b) => b.score - a.score);

  const winnerScore = sorted[0]?.score ?? 0;

  const onReplay = () => {
    archiveCurrent();
    const ordered = finished.winnerId
      ? reorderForWinner(finished.players, finished.winnerId)
      : finished.players;
    const players = ordered.map((p) => ({ ...p }));
    createGame(
      players,
      finished.targetScore,
      finished.entryScore,
      finished.allowNegativeScores,
    );
    navigation.replace('Game');
  };

  const onNewGame = () => {
    archiveCurrent();
    navigation.replace('Setup');
  };

  const onHome = () => {
    archiveCurrent();
    navigation.replace('Home');
  };

  return (
    <View style={styles.root}>
      <Confetti />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScrollView contentContainerStyle={styles.scroll} bounces={false}>
          <Animated.Text
            entering={FadeIn.duration(400)}
            style={styles.kicker}
          >
            🏆 {t('end.kicker')} 🏆
          </Animated.Text>

          <Animated.View style={[styles.trophyWrap, trophyStyle]}>
            <Text style={styles.trophy}>🎉</Text>
          </Animated.View>

          <Animated.Text
            entering={FadeInDown.duration(500).delay(150)}
            style={styles.winnerName}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}
          >
            {winner?.name ?? '?'}
          </Animated.Text>

          <Animated.Text
            entering={FadeInDown.duration(500).delay(300)}
            style={styles.winnerScore}
          >
            {winnerScore}
          </Animated.Text>

          <Animated.Text
            entering={FadeIn.duration(400).delay(500)}
            style={styles.scoreboardLabel}
          >
            {t('end.finalScores')}
          </Animated.Text>

          <View style={styles.scoreboard}>
            {sorted.map((row, idx) => (
              <Animated.View
                key={row.player.id}
                entering={FadeInDown.duration(450)
                  .delay(600 + idx * 110)
                  .easing(Easing.out(Easing.quad))}
                style={[
                  styles.row,
                  idx === 0 && styles.rowWinner,
                ]}
              >
                <Text style={styles.rank}>
                  {idx < MEDALS.length ? MEDALS[idx] : `${idx + 1}`}
                </Text>
                <Text
                  style={[styles.name, idx === 0 && styles.nameWinner]}
                  numberOfLines={1}
                >
                  {row.player.name}
                </Text>
                <View style={styles.scoreCol}>
                  <Text style={[styles.score, idx === 0 && styles.scoreWinner]}>
                    {row.score}
                  </Text>
                  {idx > 0 && (
                    <Text style={styles.gap}>
                      −{winnerScore - row.score}
                    </Text>
                  )}
                </View>
              </Animated.View>
            ))}
          </View>
        </ScrollView>

        <Animated.View
          entering={FadeInDown.duration(500).delay(900 + sorted.length * 110)}
          style={styles.actions}
        >
          <Button
            label={t('end.playAgain')}
            size="lg"
            variant="primary"
            onPress={onReplay}
          />
          <View style={styles.actionsRow}>
            <Button
              label={t('end.newGame')}
              size="md"
              variant="secondary"
              onPress={onNewGame}
              style={{ flex: 1 }}
            />
            <Button
              label={t('end.home')}
              size="md"
              variant="ghost"
              onPress={onHome}
              style={{ flex: 1 }}
            />
          </View>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  safe: { flex: 1 },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    alignItems: 'center',
  },
  kicker: {
    color: colors.win,
    fontSize: font.small,
    fontWeight: '900',
    letterSpacing: 3,
    marginBottom: spacing.sm,
  },
  trophyWrap: { marginVertical: spacing.sm },
  trophy: { fontSize: 96, textAlign: 'center' },
  winnerName: {
    color: colors.text,
    fontSize: 56,
    fontWeight: '900',
    letterSpacing: -1.5,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  winnerScore: {
    color: colors.win,
    fontSize: 40,
    fontWeight: '900',
    letterSpacing: -1,
    marginTop: spacing.xs,
    marginBottom: spacing.xl,
  },
  scoreboardLabel: {
    color: colors.textMuted,
    fontSize: font.small,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: spacing.md,
  },
  scoreboard: { width: '100%', gap: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  rowWinner: {
    backgroundColor: '#2a2008',
    borderWidth: 1,
    borderColor: colors.win,
  },
  rank: {
    fontSize: font.h2,
    fontWeight: '900',
    color: colors.textMuted,
    width: 36,
    textAlign: 'center',
  },
  name: {
    color: colors.text,
    fontSize: font.h3,
    fontWeight: '700',
    flex: 1,
  },
  nameWinner: { color: colors.win },
  scoreCol: { alignItems: 'flex-end' },
  score: {
    color: colors.text,
    fontSize: font.h2,
    fontWeight: '900',
  },
  scoreWinner: { color: colors.win },
  gap: {
    color: colors.textDim,
    fontSize: font.small,
    marginTop: 2,
    fontWeight: '600',
  },
  actions: {
    padding: spacing.lg,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actionsRow: { flexDirection: 'row', gap: spacing.sm },
});
