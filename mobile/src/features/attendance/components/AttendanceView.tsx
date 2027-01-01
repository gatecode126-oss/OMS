import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import dayjs from 'dayjs';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { ChartNoAxesColumn, Check, Clock, Minus, TriangleAlert, X } from 'lucide-react-native';
import { Card, Empty, ListRow, PrimaryButton, Query, Rise, ScreenScaffold, SegmentedTabs, StatTile, T, Tone } from '../../../shared/components/ui';
import { Dialog } from '../../../shared/components/Overlay';
import { toast } from '../../../shared/components/Toast';
import { useAttendanceHistory } from '../hooks/useAttendance';
import { errorText, useCorrections } from '../hooks/useCorrections';
import { parseTime } from '../punch/time';
import { AttendanceRecord, CorrectionRequest } from '../types';
import { Calendar } from './Calendar';
import { CorrectionForm, FormTarget } from './CorrectionForm';
import { CorrectionList } from './CorrectionList';
import { dayInfo, DayKind, duration, hasTime, time12, workedMinutes } from './day';
import { Sheet } from './Sheet';

type Filter = 'all' | 'present' | 'late' | 'absent' | 'half';
const FILTERS: { label: string; value: Filter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Present', value: 'present' },
  { label: 'Late', value: 'late' },
  { label: 'Absent', value: 'absent' },
  { label: 'Half day', value: 'half' },
];

const ROW: Partial<Record<DayKind, { icon: typeof Check; tone: Tone }>> = {
  present: { icon: Check, tone: 'green' },
  late: { icon: Clock, tone: 'yellow' },
  half: { icon: Minus, tone: 'yellow' },
  absent: { icon: X, tone: 'pink' },
  error: { icon: TriangleAlert, tone: 'pink' },
  holiday: { icon: Check, tone: 'sky' },
  leave: { icon: Minus, tone: 'sky' },
  open: { icon: Clock, tone: 'plain' },
};

const punchLine = (r: AttendanceRecord) => {
  const mins = workedMinutes(r);
  return [`In ${time12(r.punchIn)}`, `Out ${time12(r.punchOut)}`, mins !== null && (hasTime(r.punchOut) || r.date === dayjs().format('YYYY-MM-DD')) && duration(mins)].filter(Boolean).join(' · ');
};

export const AttendanceView: React.FC<{ title: string; showHistory?: boolean }> = ({ title, showHistory }) => {
  const queryClient = useQueryClient();
  const today = dayjs().format('YYYY-MM-DD');
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState(today);
  const [filter, setFilter] = useState<Filter>('all');
  const [monthSheet, setMonthSheet] = useState(false);
  const [listSheet, setListSheet] = useState(false);
  const [form, setForm] = useState<FormTarget | null>(null);
  const [withdrawing, setWithdrawing] = useState<CorrectionRequest | null>(null);
  const [, setTick] = useState(0);

  const { records, summary: loaded, stale, holidays, hasData, isLoading, error, refetch } = useAttendanceHistory(month);
  const corrections = useCorrections();

  // Last month's numbers must not be read as this month's.
  const summary = stale ? undefined : loaded;
  const recordOf = (date: string) => records.find((r) => r.date === date);
  const holidayOf = (date: string) => (holidays as { date: string; name?: string }[]).find((h) => h.date === date);
  const infoOf = (date: string): ReturnType<typeof dayInfo> => (stale ? { kind: 'upcoming', label: 'Loading…' } : dayInfo(date, recordOf(date), holidayOf(date)));
  const dimmed = (date: string) => hasData && filter !== 'all' && infoOf(date).kind !== filter;

  // Keeps today's running duration current.
  const running = hasTime(recordOf(today)?.punchIn) && !hasTime(recordOf(today)?.punchOut);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setTick((n) => n + 1), 30000);
    return () => clearInterval(id);
  }, [running]);

  const changeMonth = (next: string) => {
    setMonth(next);
    setSelected(next === today.slice(0, 7) ? today : `${next}-01`);
  };

  const record = recordOf(selected);
  const info = infoOf(selected);
  const holiday = holidayOf(selected);
  const pending = corrections.requests.filter((r) => r.status === 'Pending');
  const mins = workedMinutes(record);
  // Only what the server sent; empty values are left out.
  const facts = ([
    ['Punch in', hasTime(record?.punchIn) && time12(record?.punchIn)],
    ['Punch out', hasTime(record?.punchOut) && time12(record?.punchOut)],
    ['Worked', mins !== null && (hasTime(record?.punchOut) || selected === today) && duration(mins)],
    ['Break', record?.breakTime],
    ['Status', record?.status],
    ['Overtime', record?.overtime],
    ['Shift', record?.shift],
    ['Work mode', record?.workMode],
    ['Source', record?.source],
  ] as [string, string | false | undefined][]).filter((f): f is [string, string] => !!f[1]);
  const detail = [
    holiday?.name,
    !stale && !record && info.kind !== 'off' && !holiday && 'No punch record',
    record?.location?.address,
    record?.breaks?.map((b) => [b.breakType || 'Break', b.startTime && b.endTime && `${time12(b.startTime)} to ${time12(b.endTime)}`].filter(Boolean).join(' ')).join(', '),
    record?.notes,
  ].filter(Boolean) as string[];
  const requestsButton = (
    <PrimaryButton
      small
      kind="soft"
      title={corrections.hasData ? `Correction requests: ${corrections.requests.length ? `${pending.length} pending` : 'none yet'}` : 'Correction requests'}
      onPress={() => setListSheet(true)}
      style={{ marginTop: 10, minHeight: 48 }}
    />
  );

  const first = dayjs(`${month}-01`);
  const history = Array.from({ length: first.daysInMonth() }, (_, i) => first.date(first.daysInMonth() - i).format('YYYY-MM-DD'))
    .filter((date) => date <= today)
    .map((date) => ({ date, record: recordOf(date), ...infoOf(date) }))
    .filter((d) => (filter === 'all' ? d.kind !== 'off' : d.kind === filter));

  const inTimes = records.filter((r) => r.date.startsWith(month)).map((r) => parseTime(r.punchIn)).filter((t) => !!t).map((t) => t!.hour() * 60 + t!.minute());
  const avgIn = inTimes.length ? time12(dayjs().startOf('day').add(Math.round(inTimes.reduce((a, b) => a + b, 0) / inTimes.length), 'minute').format('HH:mm')) : '–';
  const overtime = records.filter((r) => r.date.startsWith(month)).reduce((sum, r) => sum + Math.max(0, Math.round(((r.totalHours || 0) - 8) * 60)), 0);
  const rate = summary?.totalWorkingDays ? `${Math.round((summary.presentDays / summary.totalWorkingDays) * 100)}%` : '–';

  const withdraw = () => {
    const id = withdrawing!.id;
    setWithdrawing(null);
    corrections.withdraw.mutate(id, {
      onSuccess: () => toast.show('Request withdrawn', 'success'),
      onError: (e) => toast.show(errorText(e), 'error'),
    });
  };

  return (
    <ScreenScaffold title={title} onRefresh={() => queryClient.invalidateQueries()}>
      <Rise>
        <Calendar
          month={month}
          selected={selected}
          kindOf={(date) => (hasData ? infoOf(date).kind : undefined)}
          dimmed={dimmed}
          onSelect={setSelected}
          onMonth={changeMonth}
          onPickMonth={() => setMonthSheet(true)}
        />
      </Rise>

      <Query loading={isLoading} error={error} hasData={hasData} onRetry={refetch} skeleton={[72, 100, 220]}>
        <Rise index={1}>
          <Card style={{ paddingVertical: 14, paddingHorizontal: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <T v="row" size={15} weight="bold">{`${dayjs(selected).format('D MMMM')} · ${info.label}`}</T>
                {detail.map((line, i) => <T key={i} v="caption" muted tabular>{line}</T>)}
              </View>
              {/* Server allows one pending request per date and none for future dates. */}
              {!stale && selected <= today ? (
                pending.some((r) => r.date === selected)
                  ? <PrimaryButton small kind="soft" title="Requested" onPress={() => setListSheet(true)} />
                  : <PrimaryButton small title="Correct" onPress={() => setForm({ date: selected, record })} />
              ) : null}
            </View>
            {facts.length > 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 10, marginTop: 12 }}>
                {facts.map(([label, value]) => (
                  <View key={label} style={{ width: '50%' }}>
                    <T v="row" tabular>{value}</T>
                    <T v="caption" muted>{label}</T>
                  </View>
                ))}
              </View>
            )}
          </Card>
        </Rise>

        {showHistory ? (
          <Rise index={2} style={{ flexDirection: 'row', gap: 10 }}>
            <StatTile icon={Check} value={summary?.presentDays ?? '–'} label="Present" tone="green" />
            <StatTile icon={X} value={summary?.absentDays ?? '–'} label="Absent" tone="pink" />
            <StatTile icon={Clock} value={summary?.lateDays ?? '–'} label="Late" tone="yellow" />
            <StatTile icon={ChartNoAxesColumn} value={rate} label="Rate" tone="sky" />
          </Rise>
        ) : null}

        <Rise index={3}>
          <Card title="This month">
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {[
                ['Avg in time', avgIn],
                ['Avg hours', summary?.avgHours ? duration(Math.round(summary.avgHours * 60)) : '–'],
                ['Overtime', duration(overtime)],
              ].map(([label, value]) => (
                <View key={label} style={{ flex: 1 }}>
                  <T v="row" tabular>{value}</T>
                  <T v="caption" muted>{label}</T>
                </View>
              ))}
            </View>
          </Card>
        </Rise>

        <Rise index={4}>
          {!showHistory ? (
            <Card>
              <PrimaryButton small kind="soft" title="All days" onPress={() => router.push('/attendance-history')} style={{ minHeight: 48 }} />
              {requestsButton}
            </Card>
          ) : (
            <Card title="History">
              <SegmentedTabs scroll options={FILTERS} value={filter} onChange={setFilter} />
              {history.length === 0 ? <Empty title="No days to show" /> : history.map((d, i) => (
                <ListRow
                  key={d.date}
                  last={i === history.length - 1}
                  icon={ROW[d.kind]?.icon}
                  tone={ROW[d.kind]?.tone}
                  title={dayjs(d.date).format('ddd, D MMM')}
                  caption={d.record && hasTime(d.record.punchIn) ? punchLine(d.record) : holidayOf(d.date)?.name ?? 'No punch record'}
                  status={d.label}
                  statusTone={ROW[d.kind]?.tone}
                  onPress={() => setSelected(d.date)}
                />
              ))}
              {requestsButton}
            </Card>
          )}
        </Rise>
      </Query>

      <Sheet visible={monthSheet} title="Select month" onClose={() => setMonthSheet(false)}>
        {Array.from({ length: 6 }, (_, i) => dayjs().subtract(i, 'month')).map((m) => (
          <PrimaryButton
            key={m.format('YYYY-MM')}
            kind={m.format('YYYY-MM') === month ? 'ink' : 'soft'}
            title={m.format('MMMM YYYY')}
            onPress={() => { changeMonth(m.format('YYYY-MM')); setMonthSheet(false); }}
          />
        ))}
      </Sheet>
      <CorrectionList
        visible={listSheet}
        onClose={() => setListSheet(false)}
        corrections={corrections}
        onEdit={(request) => { setListSheet(false); setForm({ date: request.date, request }); }}
        onWithdraw={(request) => { setListSheet(false); setWithdrawing(request); }}
      />
      <CorrectionForm target={form} save={corrections.save} onClose={() => setForm(null)} />
      <Dialog
        visible={!!withdrawing}
        title="Withdraw request?"
        message={withdrawing ? `Your correction request for ${dayjs(withdrawing.date).format('D MMMM')} will be cancelled.` : ''}
        confirmLabel="Withdraw"
        intent="danger"
        onConfirm={withdraw}
        onCancel={() => setWithdrawing(null)}
      />
    </ScreenScaffold>
  );
};
