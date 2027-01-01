import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import useTheme from '../../hooks/useTheme';
import { corner, elevation, gradients, palette } from '../../theme/tokens';
import { Gradient } from './Gradient';
import { Press } from './Motion';
import { T } from './Text';

export type Tone = 'plain' | 'yellow' | 'sky' | 'green' | 'pink';

/** Pastel tones carry ink text in both themes. */
export const useTone = (tone: Tone = 'plain') => {
  const { colors } = useTheme();
  return tone === 'plain'
    ? { bg: colors.surface, fg: colors.text, sub: colors.textMuted, chip: colors.neutralLight }
    : { bg: palette[tone], fg: palette.ink, sub: palette.ink, chip: 'rgba(255,255,255,0.65)' };
};

export const Card: React.FC<{ tone?: Tone; title?: string; action?: React.ReactNode; style?: StyleProp<ViewStyle>; children?: React.ReactNode }> = ({ tone, title, action, style, children }) => {
  const t = useTone(tone);
  return (
    <View style={[{ backgroundColor: t.bg, borderRadius: corner.card, padding: 18, boxShadow: elevation.card }, style]}>
      {(title || action) && (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <T v="section" color={t.fg} accessibilityRole="header" style={{ flex: 1 }}>{title}</T>
          {action}
        </View>
      )}
      {children}
    </View>
  );
};

export const HeroCard: React.FC<{ kind?: 'blue' | 'dark'; badge?: React.ReactNode; style?: StyleProp<ViewStyle>; children: React.ReactNode }> = ({ kind = 'blue', badge, style, children }) => (
  <View style={[{ borderRadius: corner.hero, boxShadow: elevation[kind], backgroundColor: gradients[kind][1] }, style]}>
    <View style={{ borderRadius: corner.hero, overflow: 'hidden', padding: 18, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Gradient colors={gradients[kind]} kind={kind === 'blue' ? 'diagonal' : 'radial'} />
      <View style={{ flex: 1 }}>{children}</View>
      {badge ? (
        <View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: palette.ink, borderWidth: 2, borderColor: palette.ringIn, alignItems: 'center', justifyContent: 'center' }}>
          {badge}
        </View>
      ) : null}
    </View>
  </View>
);

export const IconChip: React.FC<{ icon: LucideIcon; bg?: string; size?: number; color?: string }> = ({ icon: Icon, bg, size = 36, color }) => {
  const { colors } = useTheme();
  const fg = color ?? (bg && bg !== colors.neutralLight ? palette.ink : colors.text);
  return (
    <View style={{ width: size, height: size, borderRadius: corner.chip, backgroundColor: bg ?? colors.neutralLight, alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={18} color={fg} />
    </View>
  );
};

export const StatTile: React.FC<{ icon: LucideIcon; value: string | number; label: string; tone?: Tone; caption?: string; onPress?: () => void; style?: StyleProp<ViewStyle> }> = ({ icon, value, label, tone, caption, onPress, style }) => {
  const t = useTone(tone);
  return (
    <Press
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`${label}: ${value}`}
      style={[{ flex: 1, backgroundColor: t.bg, borderRadius: corner.tile, paddingVertical: 12, paddingHorizontal: 4, alignItems: 'center', gap: 5, boxShadow: elevation.card }, style]}
    >
      <IconChip icon={icon} bg={t.chip} size={32} color={t.fg} />
      <T size={22} weight="bold" color={t.fg} tabular numberOfLines={1} adjustsFontSizeToFit>{value}</T>
      <T v="label" color={t.fg} center numberOfLines={1}>{label}</T>
      {caption ? <T v="label" weight="regular" color={t.sub} center>{caption}</T> : null}
    </Press>
  );
};

export const StatusPill: React.FC<{ label: string; tone?: Tone }> = ({ label, tone }) => {
  const t = useTone(tone);
  return (
    <View style={{ backgroundColor: tone && tone !== 'plain' ? t.bg : t.chip, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5 }}>
      <T v="caption" weight="semibold" color={t.fg} tabular>{label}</T>
    </View>
  );
};

/** Maps a server status string to a tone. */
export const statusTone = (status?: string): Tone => {
  const s = (status || '').toLowerCase();
  if (/reject|absent|cancel|overdue|high|critical|withdrawn|fail/.test(s)) return 'pink';
  if (/pending|late|half|medium|draft|hold|submitted/.test(s)) return 'yellow';
  if (/approve|present|complete|paid|released|done|active/.test(s)) return 'green';
  if (/progress|leave|wfh|low|review|qa|holiday/.test(s)) return 'sky';
  return 'plain';
};

export const ListRow: React.FC<{
  title: string;
  caption?: string;
  icon?: LucideIcon;
  tone?: Tone;
  status?: string;
  statusTone?: Tone;
  right?: React.ReactNode;
  onPress?: () => void;
  last?: boolean;
  /** Full-width content under the row, such as action buttons. */
  children?: React.ReactNode;
}> = ({ title, caption, icon, tone, status, statusTone: pillTone, right, onPress, last, children }) => {
  const { colors } = useTheme();
  const t = useTone(tone);
  return (
    <View style={{ borderBottomWidth: last ? 0 : 1, borderBottomColor: colors.neutralLight }}>
      <Press onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : 'summary'} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, minHeight: 48 }}>
        {icon ? <IconChip icon={icon} bg={tone && tone !== 'plain' ? t.bg : undefined} /> : null}
        <View style={{ flex: 1 }}>
          <T v="row" numberOfLines={2}>{title}</T>
          {caption ? <T v="caption" muted tabular>{caption}</T> : null}
        </View>
        {status ? <StatusPill label={status} tone={pillTone ?? statusTone(status)} /> : null}
        {right}
      </Press>
      {children ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 10 }}>{children}</View> : null}
    </View>
  );
};
