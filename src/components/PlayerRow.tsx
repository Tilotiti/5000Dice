import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, font, radius, spacing } from '../theme';
import { Round } from '../domain/game';

type Props = {
  name: string;
  score: number;
  target: number;
  consecutiveFails: number;
  entered: boolean;
  lastRound?: Round;
};

function formatLastRound(
  round: Round | undefined,
  t: (key: string) => string,
): { label: string; color: string } | null {
  if (!round) return null;
  switch (round.type) {
    case 'score':
      return { label: `+${round.points}`, color: colors.success };
    case 'fail':
      return { label: t('game.fail'), color: colors.warning };
    case 'penalty':
      return { label: `${round.points}`, color: colors.danger };
    case 'pass':
      return { label: t('game.pass'), color: colors.textMuted };
  }
}

export default function PlayerRow({
  name,
  score,
  target,
  consecutiveFails,
  entered,
  lastRound,
}: Props) {
  const { t } = useTranslation();
  const last = formatLastRound(lastRound, t);
  return (
    <View style={styles.row}>
      <View style={styles.leftCol}>
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
        {last && (
          <Text style={[styles.lastRound, { color: last.color }]} numberOfLines={1}>
            {last.label}
          </Text>
        )}
      </View>
      <View style={styles.right}>
        {!entered && <View style={styles.notEnteredDot} />}
        <Text style={styles.score}>{score}</Text>
        <Text style={styles.gap}>/ {target}</Text>
        {consecutiveFails > 0 && (
          <View style={styles.failBadge}>
            <Text style={styles.failBadgeText}>{consecutiveFails}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    marginBottom: spacing.xs,
  },
  leftCol: { flex: 1, gap: 2 },
  name: { color: colors.text, fontSize: font.body, fontWeight: '600' },
  lastRound: { fontSize: font.micro, fontWeight: '700', letterSpacing: 0.3 },
  right: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.xs },
  score: { color: colors.text, fontSize: font.h3, fontWeight: '800' },
  gap: { color: colors.textDim, fontSize: font.small },
  failBadge: {
    marginLeft: spacing.sm,
    backgroundColor: colors.warning,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
    minWidth: 22,
    alignItems: 'center',
  },
  failBadgeText: { color: '#1a1200', fontSize: font.micro, fontWeight: '800' },
  notEnteredDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.warning,
    marginRight: 4,
  },
});
