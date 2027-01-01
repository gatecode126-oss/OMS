import React from 'react';
import { ActivityIndicator, ScrollView, StyleProp, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import useTheme from '../../hooks/useTheme';
import { corner, palette } from '../../theme/tokens';
import { Press } from './Motion';
import { T } from './Text';

export const PrimaryButton: React.FC<{
  title: string;
  onPress: () => void;
  /** ink: main action. blue: form submit. soft: secondary. yellow: on dark hero. danger: destructive. */
  kind?: 'ink' | 'blue' | 'soft' | 'yellow' | 'danger';
  small?: boolean;
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}> = ({ title, onPress, kind = 'ink', small, icon: Icon, loading, disabled, style }) => {
  const { colors, isDark } = useTheme();
  const [bg, fg] = {
    ink: isDark ? [palette.white, palette.ink] : [palette.ink, palette.white],
    blue: [palette.blue, palette.white],
    soft: [colors.neutralLight, colors.text],
    yellow: [palette.yellow, palette.ink],
    danger: [palette.red, palette.white],
  }[kind];
  return (
    <Press
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      style={[{ minHeight: small ? 44 : 50, borderRadius: corner.pill, backgroundColor: bg, paddingHorizontal: small ? 16 : 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: disabled ? 0.45 : 1 }, style]}
    >
      {loading ? <ActivityIndicator color={fg} size="small" /> : Icon ? <Icon size={18} color={fg} /> : null}
      <T v="row" color={fg}>{title}</T>
    </Press>
  );
};

export function SegmentedTabs<V extends string>({ options, value, onChange, scroll }: {
  options: { label: string; value: V }[];
  value: V;
  onChange: (v: V) => void;
  /** For more than four options. */
  scroll?: boolean;
}) {
  const { colors, isDark } = useTheme();
  const items = options.map((o) => {
    const on = o.value === value;
    return (
      <Press
        key={o.value}
        onPress={() => onChange(o.value)}
        accessibilityRole="tab"
        accessibilityState={{ selected: on }}
        style={{ flex: scroll ? undefined : 1, minHeight: 44, paddingHorizontal: scroll ? 18 : 4, borderRadius: corner.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? (isDark ? palette.white : palette.ink) : colors.surface }}
      >
        <T v="row" color={on ? (isDark ? palette.ink : palette.white) : colors.text} numberOfLines={1}>{o.label}</T>
      </Press>
    );
  });
  return scroll ? (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 18 }} style={{ marginHorizontal: -18, flexGrow: 0 }}>
      {items}
    </ScrollView>
  ) : (
    <View style={{ flexDirection: 'row', gap: 8 }}>{items}</View>
  );
}

export const FormField: React.FC<TextInputProps & {
  label?: string;
  error?: string;
  /** Makes the field a button, for pickers. */
  onPress?: () => void;
  right?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
}> = ({ label, error, onPress, right, containerStyle, style, multiline, editable = true, ...input }) => {
  const { colors, typography } = useTheme();
  const box = (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, borderRadius: 14, backgroundColor: colors.neutralLight, paddingHorizontal: 12, borderWidth: 1, borderColor: error ? colors.danger : 'transparent' }}>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textLight}
        multiline={multiline}
        editable={editable && !onPress}
        pointerEvents={onPress ? 'none' : undefined}
        {...input}
        style={[{ flex: 1, paddingVertical: 10, color: colors.text, fontFamily: typography.fonts.medium, fontSize: 14, minHeight: multiline ? 92 : undefined, textAlignVertical: multiline ? 'top' : 'center' }, style]}
      />
      {right}
    </View>
  );
  return (
    <View style={[{ gap: 4 }, containerStyle]}>
      {label ? <T v="body" weight="semibold">{label}</T> : null}
      {onPress ? <Press onPress={onPress} accessibilityLabel={`${label}: ${input.value || input.placeholder || ''}`}>{box}</Press> : box}
      {error ? <T v="caption" color={colors.danger} accessibilityLiveRegion="polite">{error}</T> : null}
    </View>
  );
};

export const ProgressBar: React.FC<{ value: number; color?: string; track?: string }> = ({ value, color, track }) => {
  const { colors } = useTheme();
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: track ?? colors.neutralLight, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(100, value || 0))}%`, height: 8, borderRadius: 4, backgroundColor: color ?? colors.primary }} />
    </View>
  );
};
