/** Segmented ring of project statuses. */
import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import useTheme from '../../../shared/hooks/useTheme';
import { T } from '../../../shared/components/ui';

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

export default function DonutChart({ data, total, size = 130, strokeWidth = 14 }: { data: DonutSegment[]; total: number; size?: number; strokeWidth?: number }) {
  const { colors } = useTheme();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const ring = { cx: size / 2, cy: size / 2, r: radius, strokeWidth, fill: 'transparent' };
  let offset = 0;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
          <Circle {...ring} stroke={colors.neutralLight} />
          {total > 0 &&
            data.filter((s) => s.value > 0).map((s) => {
              const length = (s.value / total) * circumference;
              const start = offset;
              offset += length;
              return <Circle key={s.label} {...ring} stroke={s.color} strokeDasharray={`${length} ${circumference - length}`} strokeDashoffset={-start} />;
            })}
        </G>
      </Svg>
      <T v="section" size={26} tabular>{total}</T>
      <T v="label" muted>Projects</T>
    </View>
  );
}
