import React, { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

/** Fills the parent. react-native-svg is already bundled, so no gradient dependency. */
export const Gradient: React.FC<{ colors: string[]; kind?: 'vertical' | 'diagonal' | 'radial' }> = ({ colors, kind = 'vertical' }) => {
  const id = useId();
  const stops = colors.map((c, i) => <Stop key={c + i} offset={i / (colors.length - 1)} stopColor={c} />);
  return (
    // The View covers the parent's padding too; percentage sizes on the Svg itself would not.
    <View style={StyleSheet.absoluteFill} pointerEvents="none"><Svg width="100%" height="100%">
      <Defs>
        {kind === 'radial' ? (
          <RadialGradient id={id} cx="50%" cy="35%" r="75%">{stops}</RadialGradient>
        ) : (
          <LinearGradient id={id} x1="0" y1="0" x2={kind === 'diagonal' ? '1' : '0'} y2="1">{stops}</LinearGradient>
        )}
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg></View>
  );
};
