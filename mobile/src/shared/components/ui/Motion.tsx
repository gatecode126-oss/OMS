import React from 'react';
import { Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated, { Easing, FadeInDown, ReduceMotion } from 'react-native-reanimated';

/** Card entrance: rise 14 and fade, staggered, once per mount. */
export const Rise: React.FC<{ index?: number; style?: StyleProp<ViewStyle>; children: React.ReactNode }> = ({ index = 0, style, children }) => (
  <Animated.View
    style={style}
    entering={FadeInDown.duration(600)
      .delay(Math.min(index, 8) * 65)
      .easing(Easing.bezier(0.2, 0.8, 0.2, 1))
      .withInitialValues({ transform: [{ translateY: 14 }] })
      .reduceMotion(ReduceMotion.System)}
  >
    {children}
  </Animated.View>
);

/** Pressable with the shared pressed state. */
export const Press: React.FC<PressableProps & { style?: StyleProp<ViewStyle> }> = ({ style, accessibilityRole = 'button', ...rest }) => (
  <Pressable
    accessibilityRole={accessibilityRole}
    {...rest}
    style={({ pressed }) => [style, pressed && { transform: [{ scale: 0.96 }] }]}
  />
);
