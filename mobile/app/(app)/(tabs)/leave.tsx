/** Leave: balances, requests, holidays. Layout: design/Leave.dc.html */
import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Check, CircleSlash, Clock, Umbrella, X } from 'lucide-react-native';
import { Card, Empty, HeroCard, ListRow, PrimaryButton, ProgressBar, Query, Rise, ScreenScaffold, SegmentedTabs, T, statusTone } from '../../../src/shared/components/ui';
import useAuthStore from '../../../src/shared/store/authStore';
import apiClient from '../../../src/shared/services/apiClient';
import useTheme from '../../../src/shared/hooks/useTheme';
import { palette } from '../../../src/shared/theme/tokens';
import { toast } from '../../../src/shared/components/Toast';
import { useCancelLeaveRequest, useLeavePolicies, useLeaveRequests } from '../../../src/features/leaves/hooks/useLeaves';
import { leaveBalances } from '../../../src/features/leaves/balances';
import { LeaveRequest } from '../../../src/features/leaves/types';

type StatusTab = 'Pending' | 'Approved' | 'Rejected' | 'History';
const TABS = (['Pending', 'Approved', 'Rejected', 'History'] as StatusTab[]).map((t) => ({ label: t, value: t }));
const ICONS: Record<string, typeof Check> = { Approved: Check, Rejected: X, Cancelled: CircleSlash, Pending: Clock };

const num = (n: number) => (n % 1 === 0 ? n.toFixed(0) : n.toFixed(1));
const plural = (n: number) => `${num(n)} ${n === 1 ? 'day' : 'days'}`;
const range = (from: string, to: string) =>
  from === to ? dayjs(from).format('D MMM YYYY') : `${dayjs(from).format('D MMM')} – ${dayjs(to).format('D MMM YYYY')}`;

export default function LeaveScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const [tab, setTab] = useState<StatusTab>('Pending');

  const requests = useLeaveRequests(user?.id);
  const policies = useLeavePolicies();
  const holidays = useQuery({
    queryKey: ['holidays'],
    queryFn: async (): Promise<{ id?: string; name: string; date: string; type?: string }[]> =>
      (await apiClient.get('/api/v1/holidays')).data?.data || [],
  });
  const cancel = useCancelLeaveRequest();

  const refresh = () =>
    Promise.all(['leaves', 'profile', 'dashboard', 'holidays'].map((k) => queryClient.invalidateQueries({ queryKey: [k] })));

  const mine = (requests.data || []).filter((r) => r.employeeId === user?.id);
  const balances = leaveBalances(policies.data || [], mine, user?.id);
  const sum = (key: 'remaining' | 'used' | 'total') => balances.reduce((n, b) => n + b[key], 0);
  const byStatus = (s: string) => mine.filter((r) => r.status === s);
  const shown = tab === 'History' ? mine : byStatus(tab);

  const year = dayjs().format('YYYY');
  const usage: Record<string, number> = {};
  byStatus('Approved')
    .filter((r) => r.fromDate?.startsWith(year))
    .forEach((r) => { usage[r.type] = (usage[r.type] || 0) + (r.days || 0); });
  const yearHolidays = (holidays.data || []).filter((h) => h.date >= `${year}-01-01`).sort((a, b) => a.date.localeCompare(b.date));

  const withdraw = (id: string) =>
    cancel.mutate(
      { id, status: 'Cancelled', approverNotes: 'Withdrawn by employee' },
      { onError: (err: any) => toast.error(err.response?.data?.message || 'Unable to withdraw request. Please contact your manager or HR department.') },
    );

  const edit = (r: LeaveRequest) =>
    router.push({
      pathname: '/apply-leave' as any,
      params: { editId: r.id, type: r.type, fromDate: r.fromDate, toDate: r.toDate, reason: r.reason },
    });

  return (
    <ScreenScaffold title="Leave" onRefresh={refresh}>
      <Query
        loading={requests.isLoading || policies.isLoading}
        error={requests.error || policies.error}
        hasData={!!requests.data && !!policies.data}
        onRetry={refresh}
        skeleton={[110, 90, 200]}
      >
        <Rise>
          <HeroCard badge={<Umbrella size={30} color={palette.yellow} />}>
            <T color={palette.white}>{balances.length === 1 ? `${balances[0].policy.leaveName} left` : 'Leave left'}</T>
            <T v="hero" size={56} color={palette.white} tabular numberOfLines={1} adjustsFontSizeToFit>
              {balances.length ? num(sum('remaining')) : '–'}
            </T>
            {balances.length ? <T color={palette.white} tabular>{num(sum('used'))} used of {num(sum('total'))}</T> : null}
          </HeroCard>
        </Rise>

        <PrimaryButton title="Apply for leave" onPress={() => router.push('/apply-leave' as any)} />

        {balances.length ? (
          <Rise index={2}>
            <Card title="Balances" style={{ gap: 10 }}>
              {balances.map((b) => (
                <View key={b.policy.id} style={{ backgroundColor: colors.neutralLight, borderRadius: 18, padding: 14, gap: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <T v="row" size={15} weight="bold">{b.policy.leaveName}</T>
                      <T v="caption" muted tabular>{num(b.used)} used of {num(b.total)}</T>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <T size={28} weight="bold" tabular>{num(b.remaining)}</T>
                      <T v="caption" muted>left</T>
                    </View>
                  </View>
                  <ProgressBar value={b.total ? (b.remaining / b.total) * 100 : 0} />
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
                    <T v="caption" muted tabular>Yearly {num(b.policy.defaultDays || 0)}</T>
                    <T v="caption" muted tabular>Carry forward {num(b.policy.maxCarryForward || 0)}</T>
                  </View>
                </View>
              ))}
            </Card>
          </Rise>
        ) : null}

        <Rise index={3}>
          <Card title="Requests">
            <SegmentedTabs scroll options={TABS} value={tab} onChange={setTab} />
            {shown.length === 0 ? (
              <T muted style={{ paddingTop: 12 }}>
                {tab === 'History' ? 'No leave requests yet' : `No ${tab.toLowerCase()} leave requests`}
              </T>
            ) : (
              shown.map((r, i) => (
                <ListRow
                  key={r.id}
                  icon={ICONS[r.status] || Clock}
                  tone={statusTone(r.status)}
                  title={`${r.type} · ${plural(r.days)}`}
                  caption={[range(r.fromDate, r.toDate), r.reason ? `“${r.reason}”` : '', r.appliedDate ? `applied ${dayjs(r.appliedDate).format('D MMM')}` : ''].filter(Boolean).join(' · ')}
                  status={r.status}
                  last={i === shown.length - 1}
                >
                  {r.approverNotes ? <T v="caption" muted style={{ width: '100%' }}>Note: {r.approverNotes}</T> : null}
                  {r.status === 'Pending' ? (
                    <>
                      <PrimaryButton small kind="soft" title="Edit" onPress={() => edit(r)} />
                      <PrimaryButton small kind="danger" title="Withdraw" loading={cancel.isPending && cancel.variables?.id === r.id} disabled={cancel.isPending} onPress={() => withdraw(r.id)} />
                    </>
                  ) : null}
                </ListRow>
              ))
            )}
          </Card>
        </Rise>

        <Rise index={4}>
          <Card tone="yellow" title={`Usage in ${year}`}>
            {Object.keys(usage).length === 0 ? (
              <T color={palette.ink}>No leave used yet</T>
            ) : (
              Object.entries(usage).map(([type, days]) => (
                <T key={type} color={palette.ink} tabular>{type}: {plural(days)}</T>
              ))
            )}
          </Card>
        </Rise>
      </Query>

      <Rise index={5}>
        <Card title="Holidays">
          {holidays.isError && !holidays.data ? (
            <Empty title="Could not load holidays" action="Try again" onAction={() => holidays.refetch()} />
          ) : yearHolidays.length === 0 ? (
            <T muted>{holidays.isLoading ? 'Loading…' : 'None listed yet'}</T>
          ) : (
            yearHolidays.map((h, i) => (
              <ListRow key={h.id || h.date + h.name} title={h.name} caption={[dayjs(h.date).format('ddd, D MMM YYYY'), h.type].filter(Boolean).join(' · ')} last={i === yearHolidays.length - 1} />
            ))
          )}
        </Card>
      </Rise>
    </ScreenScaffold>
  );
}
