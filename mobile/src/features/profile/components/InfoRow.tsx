import React from 'react';
import { View } from 'react-native';
import { T } from '../../../shared/components/ui';
import useTheme from '../../../shared/hooks/useTheme';

export const InfoRow = ({ label, value }: { label: string; value?: string | number | null }) => {
  const { colors } = useTheme();
  return (
    <View style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.neutralLight }}>
      <T v="caption" muted>{label}</T>
      <T v="row" selectable>{value || value === 0 ? value : '—'}</T>
    </View>
  );
};
