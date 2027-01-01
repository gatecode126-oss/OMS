import React from 'react';
import { View, ViewStyle } from 'react-native';
import dayjs from 'dayjs';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Card, Press, T } from '../../../shared/components/ui';
import useTheme from '../../../shared/hooks/useTheme';
import { palette } from '../../../shared/theme/tokens';
import { DayKind } from './day';

/** Soft cell per status; the text colour stays readable on it in both themes. */
const CELL: Partial<Record<DayKind, { box: ViewStyle; text: string }>> = {
  present: { box: { backgroundColor: palette.green }, text: palette.ink },
  late: { box: { backgroundColor: palette.yellow }, text: palette.ink },
  half: { box: { backgroundColor: palette.yellow }, text: palette.ink },
  absent: { box: { backgroundColor: palette.pink }, text: palette.red },
  // Outlined, so it is not mistaken for absent.
  error: { box: { borderWidth: 2, borderColor: palette.red }, text: palette.red },
  holiday: { box: { backgroundColor: palette.sky }, text: palette.ink },
  leave: { box: { backgroundColor: palette.sky }, text: palette.ink },
};

const LEGEND: [string, DayKind][] = [
  ['Present', 'present'],
  ['Late / half', 'late'],
  ['Absent', 'absent'],
  ['Punch error', 'error'],
  ['Holiday / leave', 'holiday'],
];

export const Calendar: React.FC<{
  month: string;
  selected: string;
  kindOf: (date: string) => DayKind | undefined;
  dimmed?: (date: string) => boolean;
  /** Date-range picking: paints from..to, and hides the status legend. */
  range?: [string, string];
  /** Days before this cannot be picked. */
  min?: string;
  onSelect: (date: string) => void;
  onMonth: (month: string) => void;
  onPickMonth?: () => void;
}> = ({ month, selected, kindOf, dimmed, range, min, onSelect, onMonth, onPickMonth }) => {
  const { colors, isDark } = useTheme();
  const first = dayjs(`${month}-01`);
  const today = dayjs().format('YYYY-MM-DD');
  const blanks = (first.day() + 6) % 7;
  const cells = Array.from({ length: Math.ceil((blanks + first.daysInMonth()) / 7) * 7 }, (_, i) => {
    const n = i - blanks + 1;
    return n >= 1 && n <= first.daysInMonth() ? first.date(n) : null;
  });
  const step = (by: number) => onMonth(first.add(by, 'month').format('YYYY-MM'));
  const arrow = { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.neutralLight, alignItems: 'center' as const, justifyContent: 'center' as const };
  const column = { width: `${100 / 7}%` as const };

  return (
    <Card style={{ paddingHorizontal: 12, paddingVertical: 14, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Press onPress={() => step(-1)} accessibilityLabel="Previous month" style={arrow}><ChevronLeft size={20} color={colors.text} /></Press>
        <Press onPress={onPickMonth} disabled={!onPickMonth} accessibilityLabel={first.format('MMMM YYYY')} style={{ flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <T v="section">{first.format('MMMM YYYY')}</T>
          {onPickMonth ? <ChevronDown size={16} color={colors.textMuted} /> : null}
        </Press>
        <Press onPress={() => step(1)} accessibilityLabel="Next month" style={arrow}><ChevronRight size={20} color={colors.text} /></Press>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
          <T key={d} v="label" muted center style={[column, { paddingVertical: 4 }]}>{d}</T>
        ))}
        {cells.map((day, i) => {
          if (!day) return <View key={i} style={column} />;
          const date = day.format('YYYY-MM-DD');
          const kind = kindOf(date);
          const end = !!range && (date === range[0] || date === range[1]);
          const between = !!range && date > range[0] && date < range[1];
          const off = !!min && date < min;
          const on = range ? end : date === selected;
          const cell = kind ? CELL[kind] : undefined;
          const quiet = kind === 'off' || kind === 'upcoming';
          return (
            <Press
              key={i}
              onPress={() => onSelect(date)}
              disabled={off}
              accessibilityLabel={`${day.format('D MMMM')}${kind ? `, ${kind}` : ''}`}
              accessibilityState={{ selected: on }}
              style={[column, { minHeight: 46, alignItems: 'center', justifyContent: 'center', opacity: off || dimmed?.(date) ? 0.25 : 1 }]}
            >
              <View
                style={[
                  { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
                  cell?.box,
                  date === today && { borderWidth: 2, borderColor: range ? colors.text : isDark ? palette.ringIn : palette.blue },
                  between && { backgroundColor: palette.green },
                  on && (range ? { backgroundColor: palette.yellow, borderColor: palette.yellow } : { backgroundColor: palette.blue, borderColor: palette.blue }),
                ]}
              >
                <T v="row" color={on ? (range ? palette.ink : palette.white) : between ? palette.ink : cell?.text ?? (quiet ? colors.textLight : colors.text)} tabular maxFontSizeMultiplier={1.3}>{day.date()}</T>
              </View>
            </Press>
          );
        })}
      </View>

      {range ? null : <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 12, rowGap: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border }}>
        {LEGEND.map(([label, kind]) => (
          <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <View style={[{ width: 12, height: 12, borderRadius: 6 }, CELL[kind]!.box]} />
            <T v="caption" muted>{label}</T>
          </View>
        ))}
      </View>}
    </Card>
  );
};
