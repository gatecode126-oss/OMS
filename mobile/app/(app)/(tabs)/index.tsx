/** Home and punch. Layout: design/Main.dc.html */
import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { AnalogClock, Card, Empty, Failed, HeroCard, HoldToPunchButton, ListRow, Press, ProgressBar, Rise, ScreenScaffold, Skeletons, StatusPill, T, statusTone } from '../../../src/shared/components/ui';
import useAuthStore from '../../../src/shared/store/authStore';
import useTheme from '../../../src/shared/hooks/useTheme';
import { elevation, palette } from '../../../src/shared/theme/tokens';
import { connectSocket } from '../../../src/shared/services/socketManager';
import { useAttendance, useAttendanceHistory } from '../../../src/features/attendance/hooks/useAttendance';
import { usePunch } from '../../../src/features/attendance/punch/usePunch';
import { hhmmss, parseShift, parseTime } from '../../../src/features/attendance/punch/time';
import { time12 } from '../../../src/features/attendance/components/day';
import { useProfile } from '../../../src/features/profile';
import dashboardApi from '../../../src/features/dashboard/api/dashboardApi';

/** Ticks once a second; only the clock and timer re-render with it. */
const useNow = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
};

function ClockHero({ shift }: { shift?: string }) {
  const now = useNow();
  const d = dayjs(now);
  return (
    <HeroCard>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <T color={palette.white}>{d.format('dddd, D MMMM')}</T>
          <T v="hero" size={40} color={palette.white} tabular numberOfLines={1} adjustsFontSizeToFit>
            {d.format('hh:mm')}<T size={18} weight="bold" color={palette.yellow} tabular> {d.format('ss')}</T>
          </T>
          <T color={palette.white}>{d.format('A')}{shift ? ` · Shift ${shift}` : ''}</T>
        </View>
        <AnalogClock now={now} />
      </View>
    </HeroCard>
  );
}

const Time = ({ bg, label, value }: { bg: string; label: string; value: string }) => (
  <View accessible accessibilityLabel={`${label}: ${value}`} style={{ flex: 1, alignItems: 'center', gap: 10, paddingVertical: 18, paddingHorizontal: 6, borderRadius: 18, backgroundColor: bg }}>
    <T size={17} weight="bold" color={palette.ink} tabular numberOfLines={1} adjustsFontSizeToFit>{value}</T>
    <T v="label" color={palette.ink} numberOfLines={1}>{label}</T>
  </View>
);

function DayCard({ record, shift, rate }: { record: any; shift?: string; rate?: number }) {
  const now = useNow();
  const start = parseTime(record?.punchIn);
  const end = parseTime(record?.punchOut);
  const worked = start ? (end ?? dayjs(now)).diff(start, 'second') : 0;
  const window = parseShift(shift);
  const overtime = record?.totalHours > 8 ? hhmmss((record.totalHours - 8) * 3600) : null;
  return (
    <Card style={{ paddingHorizontal: 14, paddingVertical: 16, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <T v="section" style={{ flex: 1 }}>Today</T>
        <StatusPill label={record?.status || 'Not punched'} tone={statusTone(record?.status)} />
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Time bg={palette.sky} label="Punch in" value={time12(record?.punchIn)} />
        <Time bg={palette.pink} label="Punch out" value={time12(record?.punchOut)} />
        <Time bg={palette.yellow} label="Worked" value={hhmmss(worked)} />
      </View>
      {window ? (
        <View style={{ gap: 4 }}>
          <ProgressBar value={(dayjs(now).diff(window[0]) / window[1].diff(window[0])) * 100} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <T v="caption" muted tabular>{window[0].format('hh:mm A')}</T>
            <T v="caption" muted tabular>{window[1].format('hh:mm A')}</T>
          </View>
        </View>
      ) : null}
      {overtime || rate !== undefined ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {overtime ? <T v="caption" muted tabular>Overtime {overtime}</T> : null}
          {rate !== undefined ? <T v="caption" muted tabular style={{ marginLeft: 'auto' }}>Attendance {rate}% this month</T> : null}
        </View>
      ) : null}
    </Card>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { colors } = useTheme();
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const { data: profile } = useProfile() as { data: any };
  const { todayRecord, loadingStatus, refetchStatus } = useAttendance();
  const { summary } = useAttendanceHistory(dayjs().format('YYYY-MM'));
  const events = useQuery({ queryKey: ['dashboard', 'events'], queryFn: () => dashboardApi.fetchUpcomingEvents(), enabled: !!user, staleTime: 30_000 });
  const punch = usePunch(todayRecord);

  useFocusEffect(useCallback(() => { refetchStatus(); }, [refetchStatus]));

  useEffect(() => {
    if (!token) return;
    const socket = connectSocket(token);
    const sync = () => queryClient.invalidateQueries({ queryKey: ['notifications'] });
    socket.on('notification:unread_count', sync);
    socket.on('notification:unread_reset', sync);
    return () => {
      socket.off('notification:unread_count', sync);
      socket.off('notification:unread_reset', sync);
    };
  }, [token, queryClient]);

  const rate = summary?.totalWorkingDays ? Math.round((summary.presentDays / summary.totalWorkingDays) * 100) : undefined;
  const title = `Hi, ${(user?.name || '').split(' ')[0]}`;
  const subtitle = [profile?.designation, profile?.department].filter(Boolean).join(' · ');

  return (
    <ScreenScaffold title={title} subtitle={subtitle} back={false} onRefresh={() => queryClient.invalidateQueries()}>
      <Rise><ClockHero shift={profile?.shiftTiming} /></Rise>

      {loadingStatus ? <Skeletons rows={[100]} /> : <Rise index={1}><DayCard record={todayRecord} shift={profile?.shiftTiming} rate={rate} /></Rise>}

      <Rise index={3}>
        <HeroCard kind="dark">
          <View style={{ alignItems: 'center' }}>
            <HoldToPunchButton phase={punch.phase} kind={punch.kind} message={punch.message} onHoldChange={punch.onHoldChange} onComplete={punch.punch} />
          </View>
        </HeroCard>
      </Rise>

      <Rise index={4}>
        <Card title="Upcoming events">
          {events.isError ? <Failed onRetry={events.refetch} /> :
            !events.data ? <Skeletons rows={[48]} /> :
            events.data.length === 0 ? <T muted>Nothing upcoming</T> :
            events.data.map((e, i) => (
              <ListRow key={e.id} title={e.title} caption={dayjs(e.startTime).format('ddd, D MMM · HH:mm')} last={i === events.data.length - 1} />
            ))}
        </Card>
      </Rise>
    </ScreenScaffold>
  );
}
