import React from 'react';
import { Text, TextProps, TextStyle } from 'react-native';
import useTheme from '../../hooks/useTheme';

const variants = {
  greeting: { size: 24, font: 'bold', spacing: -0.48 },
  title: { size: 30, font: 'bold', spacing: -0.6 },
  hero: { size: 44, font: 'bold' },
  section: { size: 17, font: 'bold' },
  row: { size: 14, font: 'semibold' },
  body: { size: 13, font: 'regular' },
  caption: { size: 12, font: 'regular' },
  label: { size: 11, font: 'semibold' },
} as const;

export interface TProps extends TextProps {
  v?: keyof typeof variants;
  color?: string;
  muted?: boolean;
  /** Times and counts. */
  tabular?: boolean;
  size?: number;
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
  center?: boolean;
}

export const T: React.FC<TProps> = ({ v = 'body', color, muted, tabular, size, weight, center, style, ...rest }) => {
  const { colors, typography } = useTheme();
  const spec: { size: number; font: keyof typeof typography.fonts; spacing?: number } = variants[v];
  const base: TextStyle = {
    color: color ?? (muted ? colors.textMuted : colors.text),
    fontSize: size ?? spec.size,
    fontFamily: typography.fonts[weight ?? spec.font],
    letterSpacing: spec.spacing,
    textAlign: center ? 'center' : undefined,
    // Never undefined: dropping the key makes React Native pass null and crash in processFontVariant.
    fontVariant: tabular ? ['tabular-nums'] : [],
    includeFontPadding: false,
  };
  return <Text {...rest} style={[base, style]} />;
};
