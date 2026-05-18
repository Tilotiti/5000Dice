import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import * as Haptics from 'expo-haptics';
import { colors, font, radius, spacing } from '../theme';
import { MAX_ROUND_SCORE, isValidScore } from '../domain/game';

const STEPS = [50, 100, 500, 1000] as const;

type Props = {
  value: number;
  onChange: (next: number) => void;
  onValidate: () => void;
  onFail: () => void;
  onPass: () => void;
  onUndo: () => void;
  canUndo: boolean;
  canPass: boolean;
};

export default function ScorePad({
  value,
  onChange,
  onValidate,
  onFail,
  onPass,
  onUndo,
  canUndo,
  canPass,
}: Props) {
  const { t } = useTranslation();

  const add = (n: number) => {
    const next = Math.min(MAX_ROUND_SCORE, value + n);
    onChange(next);
    Haptics.selectionAsync().catch(() => {});
  };

  const clear = () => {
    onChange(0);
    Haptics.selectionAsync().catch(() => {});
  };

  const validate = () => {
    if (value === 0 && canPass) {
      Haptics.selectionAsync().catch(() => {});
      onPass();
      return;
    }
    if (!isValidScore(value)) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onValidate();
  };

  const canValidate = isValidScore(value) || (value === 0 && canPass);

  const fail = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    onFail();
  };

  return (
    <View style={styles.container}>
      <View style={styles.accumulator}>
        <Text style={styles.accumulatorLabel}>{t('game.pointsToAdd')}</Text>
        <Text style={styles.accumulatorValue}>{value}</Text>
        <Pressable
          onPress={clear}
          disabled={value === 0}
          style={({ pressed }) => [
            styles.clearBtn,
            { opacity: value === 0 ? 0.3 : pressed ? 0.7 : 1 },
          ]}
          accessibilityLabel={t('game.clear')}
        >
          <Text style={styles.clearText}>{t('game.clear')}</Text>
        </Pressable>
      </View>

      <View style={styles.stepsGrid}>
        {STEPS.map((step) => (
          <Pressable
            key={step}
            onPress={() => add(step)}
            style={({ pressed }) => [styles.stepBtn, pressed && styles.stepBtnPressed]}
            accessibilityLabel={`+${step}`}
          >
            <Text style={styles.stepText}>+{step}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.actionsRow}>
        <Pressable
          onPress={onUndo}
          disabled={!canUndo}
          style={({ pressed }) => [
            styles.undoBtn,
            { opacity: !canUndo ? 0.3 : pressed ? 0.7 : 1 },
          ]}
          accessibilityLabel={t('game.undo')}
        >
          <Text style={styles.undoText}>↶</Text>
        </Pressable>
        <Pressable
          onPress={fail}
          style={({ pressed }) => [styles.failBtn, pressed && { opacity: 0.8 }]}
          accessibilityLabel={t('game.fail')}
        >
          <Text style={styles.failText}>{t('game.fail')}</Text>
        </Pressable>
        <Pressable
          onPress={validate}
          disabled={!canValidate}
          style={({ pressed }) => [
            styles.validateBtn,
            { opacity: !canValidate ? 0.4 : pressed ? 0.85 : 1 },
          ]}
          accessibilityLabel={t('game.validate')}
        >
          <Text style={styles.validateText}>
            {value === 0 && canPass ? t('game.pass') : t('game.validate')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  accumulator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  accumulatorLabel: {
    color: colors.textDim,
    fontSize: font.h2,
    fontWeight: '600',
  },
  accumulatorValue: {
    color: colors.text,
    fontSize: 48,
    fontWeight: '900',
    letterSpacing: -1,
    flex: 1,
    textAlign: 'center',
  },
  clearBtn: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    minWidth: 56,
    alignItems: 'center',
  },
  clearText: { color: colors.text, fontSize: font.h3, fontWeight: '700' },
  stepsGrid: { flexDirection: 'row', gap: spacing.sm },
  stepBtn: {
    flex: 1,
    backgroundColor: colors.surfaceAlt,
    paddingVertical: spacing.xl,
    borderRadius: radius.md,
    alignItems: 'center',
    minHeight: 68,
    justifyContent: 'center',
  },
  stepBtnPressed: { backgroundColor: colors.border },
  stepText: { color: colors.text, fontSize: font.h2, fontWeight: '800' },
  actionsRow: { flexDirection: 'row', gap: spacing.sm },
  undoBtn: {
    width: 64,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 72,
  },
  undoText: { color: colors.text, fontSize: 28, fontWeight: '700' },
  failBtn: {
    flex: 1,
    backgroundColor: colors.danger,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 72,
  },
  failText: { color: '#fff', fontSize: font.h2, fontWeight: '900' },
  validateBtn: {
    flex: 2,
    backgroundColor: colors.success,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 72,
  },
  validateText: { color: '#06210e', fontSize: font.h2, fontWeight: '900' },
});
