import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconDotsVertical } from '@tabler/icons-react-native';
import { useTranslation } from 'react-i18next';
import { useGame } from '../state/GameContext';
import { ScreenProps } from '../navigation/types';
import { canUndo } from '../domain/game';
import { colors, font, spacing } from '../theme';
import ScorePad from '../components/ScorePad';
import TurnHeader from '../components/TurnHeader';
import PlayerRow from '../components/PlayerRow';

export default function GameScreen({ navigation }: ScreenProps<'Game'>) {
  const { t } = useTranslation();
  const {
    state,
    derived,
    recordScore,
    recordFail,
    recordPass,
    undo,
    discardCurrent,
  } = useGame();
  const [pending, setPending] = useState<number>(0);

  const game = state.current;

  useEffect(() => {
    if (!game) {
      navigation.replace('Home');
      return;
    }
    if (game.winnerId && game.finishedAt) {
      navigation.replace('GameEnd');
    }
  }, [game, navigation]);

  // Reset pending when turn changes
  useEffect(() => {
    setPending(0);
  }, [game?.currentTurnIndex, game?.rounds.length]);

  if (!game || !derived || !derived.currentPlayer) return null;

  const currentPlayerId = derived.currentPlayer.id;
  const currentState = derived.byPlayerId[currentPlayerId];

  const onValidate = () => {
    if (pending <= 0) return;
    recordScore(pending);
  };

  const onFail = () => {
    recordFail();
  };

  const onPass = () => {
    recordPass();
  };

  const onUndo = () => {
    if (pending > 0) {
      setPending(0);
      return;
    }
    undo();
  };

  const onExit = () => {
    Alert.alert(
      t('game.exitConfirmTitle'),
      t('game.exitConfirmMessage'),
      [
        { text: t('game.exitConfirmKeep'), style: 'cancel' },
        {
          text: t('game.exitConfirmDiscard'),
          style: 'destructive',
          onPress: () => {
            discardCurrent();
            navigation.replace('Home');
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable
          onPress={onExit}
          hitSlop={12}
          style={({ pressed }) => [styles.topBtn, pressed && { opacity: 0.6 }]}
          accessibilityLabel={t('game.exit')}
        >
          <Text style={styles.topBtnText}>✕</Text>
        </Pressable>
        <Text style={styles.title}>{game.targetScore}</Text>
        <Pressable
          onPress={() => navigation.navigate('GameEdit')}
          hitSlop={12}
          style={({ pressed }) => [styles.topBtn, pressed && { opacity: 0.6 }]}
          accessibilityLabel={t('game.edit')}
        >
          <IconDotsVertical color={colors.text} size={24} />
        </Pressable>
      </View>

      <View style={styles.body}>
        <TurnHeader
          playerName={derived.currentPlayer.name}
          score={currentState.score}
          remaining={game.targetScore - currentState.score}
          consecutiveFails={currentState.consecutiveFails}
          entered={currentState.entered}
          entryScore={game.entryScore ?? 0}
        />

        <View style={styles.others}>
          {game.players
            .filter((p) => p.id !== currentPlayerId)
            .map((p) => {
              const s = derived.byPlayerId[p.id];
              return (
                <PlayerRow
                  key={p.id}
                  name={p.name}
                  score={s.score}
                  target={game.targetScore}
                  consecutiveFails={s.consecutiveFails}
                  entered={s.entered}
                  lastRound={s.lastRound}
                />
              );
            })}
        </View>
      </View>

      <View style={styles.pad}>
        <ScorePad
          value={pending}
          onChange={setPending}
          onValidate={onValidate}
          onFail={onFail}
          onPass={onPass}
          onUndo={onUndo}
          canUndo={pending > 0 || canUndo(game)}
          canPass={!currentState.entered}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  topBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBtnText: { color: colors.textMuted, fontSize: font.h2, fontWeight: '700' },
  title: { color: colors.textMuted, fontSize: font.h3, fontWeight: '700' },
  body: { paddingHorizontal: spacing.lg, gap: spacing.md, flex: 1 },
  others: { marginTop: spacing.md, gap: spacing.xs },
  pad: { padding: spacing.lg, paddingTop: 0 },
});
