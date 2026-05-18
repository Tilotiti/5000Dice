import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, font, radius, spacing } from '../theme';
import { FAIL_PENALTY_THRESHOLD } from '../domain/game';

type Props = {
  playerName: string;
  score: number;
  remaining: number;
  consecutiveFails: number;
  entered: boolean;
  entryScore: number;
};

export default function TurnHeader({
  playerName,
  score,
  remaining,
  consecutiveFails,
  entered,
  entryScore,
}: Props) {
  const { t } = useTranslation();
  const warning = consecutiveFails >= 2;

  return (
    <View style={styles.container}>
      <Text style={styles.turnLabel}>{t('game.currentTurn')}</Text>
      <Text
        style={styles.name}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
      >
        {playerName}
      </Text>
      {!entered && entryScore > 0 && (
        <Text style={styles.entryBanner}>
          {t('game.notEntered', { score: entryScore })}
        </Text>
      )}
      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>{t('game.score')}</Text>
          <Text style={styles.statValue}>{score}</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>{t('game.remaining')}</Text>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            {Math.max(0, remaining)}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>{t('game.fails')}</Text>
          <View style={styles.failDots}>
            {Array.from({ length: FAIL_PENALTY_THRESHOLD }).map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  i < consecutiveFails && {
                    backgroundColor: warning ? colors.danger : colors.warning,
                  },
                ]}
              />
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  turnLabel: {
    color: colors.textMuted,
    fontSize: font.small,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    fontWeight: '700',
  },
  name: {
    color: colors.text,
    fontSize: 44,
    fontWeight: '900',
    letterSpacing: -1,
  },
  entryBanner: {
    color: colors.warning,
    fontSize: font.small,
    fontWeight: '700',
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  statBox: { flex: 1, alignItems: 'flex-start' },
  statLabel: {
    color: colors.textDim,
    fontSize: font.micro,
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontWeight: '600',
  },
  statValue: {
    color: colors.text,
    fontSize: font.h2,
    fontWeight: '800',
    marginTop: 2,
  },
  failDots: { flexDirection: 'row', gap: 6, marginTop: 6 },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.border,
  },
});
