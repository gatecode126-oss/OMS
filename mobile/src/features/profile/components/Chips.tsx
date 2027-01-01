/** Wrapping single/multi choice. */
import React from 'react';
import { View } from 'react-native';
import { Press, T } from '../../../shared/components/ui';
import useTheme from '../../../shared/hooks/useTheme';
import { palette } from '../../../shared/theme/tokens';

export const Chips = ({ label, options, value, onChange }: {
  label?: string;
  options: { label: string; value: string }[];
  value: string | string[];
  onChange: (v: string) => void;
}) => {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 4 }}>
      {label ? <T v="body" weight="semibold">{label}</T> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((o) => {
          const on = Array.isArray(value) ? value.includes(o.value) : value === o.value;
          return (
            <Press key={o.value} onPress={() => onChange(o.value)} accessibilityState={{ selected: on }} style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 24, backgroundColor: on ? palette.blue : colors.neutralLight }}>
              <T v="row" color={on ? palette.white : colors.text}>{o.label}</T>
            </Press>
          );
        })}
      </View>
    </View>
  );
};
