// Dial layout follows the clock in github.com/21vsh/singularity-ui-skill (MIT).
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Line } from 'react-native-svg';
import { palette } from '../../theme/tokens';

export const AnalogClock: React.FC<{ now: Date; size?: number }> = ({ now, size = 100 }) => {
  const s = now.getSeconds();
  const m = now.getMinutes() + s / 60;
  const h = (now.getHours() % 12) + m / 60;
  const seconds = now.getHours() * 3600 + now.getMinutes() * 60 + s;
  const face = size - 12;

  // The second hand sweeps: each tick glides to where it will be one second later.
  const angle = useSharedValue(seconds * 6);
  useEffect(() => {
    angle.value = withTiming((seconds + 1) * 6, { duration: 1000, easing: Easing.linear });
  }, [seconds, angle]);
  const sweep = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.value}deg` }] }));

  const hand = (deg: number, from: number, to: number, width: number, color = palette.white) => (
    <Line x1={50} y1={from} x2={50} y2={to} stroke={color} strokeWidth={width} strokeLinecap="round" transform={`rotate(${deg} 50 50)`} />
  );

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, borderRadius: size * 0.22, backgroundColor: palette.ink, alignItems: 'center', justifyContent: 'center' }}
    >
      <View style={{ width: face, height: face }}>
        <Svg width={face} height={face} viewBox="0 0 100 100">
          {Array.from({ length: 12 }, (_, i) => (
            <Line key={i} x1={50} y1={6} x2={50} y2={i % 3 ? 12 : 18} stroke={palette.white} strokeOpacity={i % 3 ? 0.45 : 1} strokeWidth={1.4} strokeLinecap="round" transform={`rotate(${i * 30} 50 50)`} />
          ))}
          {hand(h * 30, 53, 27, 3.4)}
          {hand(m * 6, 55, 15, 2.4)}
        </Svg>
        <Animated.View style={[StyleSheet.absoluteFill, sweep]}>
          <Svg width={face} height={face} viewBox="0 0 100 100">
            {hand(0, 58, 12, 1.1, palette.yellow)}
            <Circle cx={50} cy={50} r={2.6} fill={palette.yellow} />
          </Svg>
        </Animated.View>
      </View>
    </View>
  );
};
