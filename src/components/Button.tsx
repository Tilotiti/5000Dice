import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  ViewStyle,
  StyleProp,
  ActivityIndicator,
} from 'react-native';
import { colors, font, radius, spacing } from '../theme';

type Variant = 'primary' | 'secondary' | 'success' | 'danger' | 'ghost';
type Size = 'sm' | 'md' | 'lg' | 'xl';

type Props = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

const bgFor: Record<Variant, string> = {
  primary: colors.primary,
  secondary: colors.surfaceAlt,
  success: colors.success,
  danger: colors.danger,
  ghost: 'transparent',
};

const fgFor: Record<Variant, string> = {
  primary: '#fff',
  secondary: colors.text,
  success: '#06210e',
  danger: '#fff',
  ghost: colors.text,
};

const sizeStyles: Record<
  Size,
  { paddingV: number; paddingH: number; fontSize: number; minHeight: number }
> = {
  sm: { paddingV: spacing.sm, paddingH: spacing.md, fontSize: font.small, minHeight: 36 },
  md: { paddingV: spacing.md, paddingH: spacing.lg, fontSize: font.body, minHeight: 48 },
  lg: { paddingV: spacing.lg, paddingH: spacing.xl, fontSize: font.h3, minHeight: 56 },
  xl: { paddingV: spacing.xl, paddingH: spacing.xl, fontSize: font.h2, minHeight: 72 },
};

export default function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled,
  loading,
  style,
  accessibilityLabel,
}: Props) {
  const sz = sizeStyles[size];
  return (
    <Pressable
      onPress={disabled || loading ? undefined : onPress}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: bgFor[variant],
          paddingVertical: sz.paddingV,
          paddingHorizontal: sz.paddingH,
          minHeight: sz.minHeight,
          opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
          borderWidth: variant === 'ghost' ? 1 : 0,
          borderColor: colors.border,
        },
        style,
      ]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
    >
      {loading ? (
        <ActivityIndicator color={fgFor[variant]} />
      ) : (
        <Text style={[styles.label, { color: fgFor[variant], fontSize: sz.fontSize }]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
