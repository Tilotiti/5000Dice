import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Updates from 'expo-updates';
import { useTranslation } from 'react-i18next';
import { colors, font, radius, spacing } from '../theme';

export default function UpdateBanner() {
  const { t } = useTranslation();
  const {
    isUpdateAvailable,
    isUpdatePending,
    isDownloading,
  } = Updates.useUpdates();

  if (__DEV__) return null;
  if (!isUpdateAvailable && !isUpdatePending && !isDownloading) return null;

  const onPress = async () => {
    try {
      if (!isUpdatePending) {
        await Updates.fetchUpdateAsync();
      }
      await Updates.reloadAsync();
    } catch {
      // ignore, user can retry
    }
  };

  const label = isUpdatePending
    ? `${t('update.ready')} • ${t('update.restart')}`
    : isDownloading
      ? t('update.downloading')
      : t('update.available');

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.banner, { opacity: pressed ? 0.8 : 1 }]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View style={styles.dot} />
      <Text style={styles.text} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    margin: spacing.sm,
    gap: spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#fff',
  },
  text: {
    color: '#fff',
    fontSize: font.small,
    fontWeight: '600',
    flex: 1,
  },
});
