import React, { useEffect } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

const { width, height } = Dimensions.get('window');
const COLORS = ['#facc15', '#22c55e', '#4f8cff', '#ef4444', '#f59e0b', '#a855f7', '#06b6d4'];
const PIECE_COUNT = 50;

function Piece({ index }: { index: number }) {
  const startX = Math.random() * width;
  const drift = (Math.random() - 0.5) * 220;
  const duration = 2600 + Math.random() * 2200;
  const delay = Math.random() * 900;
  const size = 7 + Math.random() * 9;
  const color = COLORS[index % COLORS.length];
  const initialRotation = Math.random() * 360;
  const rotateRange = 360 + Math.random() * 720;

  const ty = useSharedValue(-60);
  const tx = useSharedValue(0);
  const rot = useSharedValue(initialRotation);

  useEffect(() => {
    ty.value = withDelay(
      delay,
      withTiming(height + 80, { duration, easing: Easing.linear }),
    );
    tx.value = withDelay(
      delay,
      withTiming(drift, { duration, easing: Easing.inOut(Easing.quad) }),
    );
    rot.value = withDelay(
      delay,
      withRepeat(
        withTiming(initialRotation + rotateRange, {
          duration: 1500 + Math.random() * 1000,
          easing: Easing.linear,
        }),
        -1,
        false,
      ),
    );
  }, []);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.value },
      { translateY: ty.value },
      { rotate: `${rot.value}deg` },
    ],
  }));

  return (
    <Animated.View
      style={[
        styles.piece,
        {
          left: startX,
          width: size,
          height: size * 0.55,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}

export default function Confetti() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Array.from({ length: PIECE_COUNT }).map((_, i) => (
        <Piece key={i} index={i} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  piece: {
    position: 'absolute',
    top: 0,
    borderRadius: 2,
  },
});
