import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useGame } from '../state/GameContext';
import { ScreenProps } from '../navigation/types';
import { colors, font, spacing } from '../theme';
import Button from '../components/Button';
import UpdateBanner from '../components/UpdateBanner';

export default function HomeScreen({ navigation }: ScreenProps<'Home'>) {
  const { t } = useTranslation();
  const { state } = useGame();
  const hasCurrent = !!state.current && !state.current.finishedAt;

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <UpdateBanner />
      <View style={styles.container}>
        <View style={styles.hero}>
          <Text style={styles.title}>5000</Text>
          <Text style={styles.tagline}>{t('home.tagline')}</Text>
        </View>
        <View style={styles.actions}>
          {hasCurrent && (
            <Button
              label={t('home.resumeGame')}
              size="lg"
              variant="primary"
              onPress={() => navigation.navigate('Game')}
            />
          )}
          <Button
            label={t('home.newGame')}
            size="lg"
            variant={hasCurrent ? 'secondary' : 'primary'}
            onPress={() => navigation.navigate('Setup')}
          />
          <Button
            label={t('home.history')}
            size="md"
            variant="ghost"
            onPress={() => navigation.navigate('History')}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    justifyContent: 'space-between',
    paddingVertical: spacing.xl,
  },
  hero: { marginTop: spacing.xxl, alignItems: 'center' },
  title: { color: colors.text, fontSize: 96, fontWeight: '900', letterSpacing: -2 },
  tagline: { color: colors.textMuted, fontSize: font.body, marginTop: spacing.sm },
  actions: { gap: spacing.md },
});
