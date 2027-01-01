/** Work: my projects. Layout: design/Projects.dc.html */
import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import dayjs from 'dayjs';
import { ChevronLeft, ChevronRight, CircleCheck, CirclePause, Clock, FolderOpen, X } from 'lucide-react-native';
import { Card, FormField, ListRow, Press, PrimaryButton, ProgressBar, Query, Rise, SegmentedTabs, StatTile, StatusPill, T, statusTone, Tone } from '../../shared/components/ui';
import { Avatar } from '../../shared/components/Avatar';
import { palette } from '../../shared/theme/tokens';
import { useProjects } from '../../features/projects/hooks/useProjectsData';
import DonutChart from '../../features/projects/components/DonutChart';
import { Project } from '../../features/projects/types';

const PER_PAGE = 6;
const TONES: Tone[] = ['yellow', 'sky', 'green', 'pink'];
type Period = 'All' | 'Year' | 'Month';
const PERIODS: { label: string; value: Period }[] = [
  { label: 'This year', value: 'Year' },
  { label: 'This month', value: 'Month' },
  { label: 'All time', value: 'All' },
];
const STATUSES = ['All', 'In Progress', 'Completed', 'On Hold'].map((s) => ({ label: s, value: s }));
const active = (p: Project) => p.status === 'In Progress' || p.status === 'Active';

function ProjectCard({ item, tone, onPress }: { item: Project; tone: Tone; onPress: () => void }) {
  const daysLeft = item.deadline ? dayjs(item.deadline).diff(dayjs(), 'day') : null;
  const dates = [
    item.startDate ? `Started ${dayjs(item.startDate).format('D MMM')}` : '',
    item.deadline ? `due ${dayjs(item.deadline).format('D MMM YYYY')}` : 'no deadline',
    daysLeft === null || item.status === 'Completed' ? '' : daysLeft >= 0 ? `${daysLeft} days left` : 'Overdue',
    item.priority,
  ].filter(Boolean).join(' · ');

  return (
    <Press onPress={onPress} accessibilityLabel={`${item.name}, ${item.status}, ${item.progress || 0}%`}>
      <Card tone={tone} style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <View style={{ flex: 1, gap: 4 }}>
            <T v="caption" color={palette.ink}>{[item.projectCode || item.id, item.client, item.department].filter(Boolean).join(' · ')}</T>
            <T size={26} weight="bold" color={palette.ink}>{item.name}</T>
            <T color={palette.ink}>{[item.leader ? `Lead: ${item.leader}` : '', dates].filter(Boolean).join('\n')}</T>
          </View>
          <View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: palette.ink, alignItems: 'center', justifyContent: 'center' }}>
            <T size={16} weight="bold" color={palette.white} tabular maxFontSizeMultiplier={1.2}>{item.progress || 0}%</T>
          </View>
        </View>
        <View style={{ marginTop: 8 }}>
          <ProgressBar value={item.progress || 0} color={palette.ink} track={palette.white} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 4 }}>
          <StatusPill label={item.status} />
          <T color={palette.ink} tabular style={{ flex: 1 }}>{item.tasks?.length ?? item.tasksTotal ?? 0} tasks</T>
          {item.members?.slice(0, 3).map((m, i) => <Avatar key={i} name={m} size={26} />)}
          {(item.members?.length || 0) > 3 ? <T v="caption" color={palette.ink}>+{item.members.length - 3}</T> : null}
        </View>
      </Card>
    </Press>
  );
}

export function ProjectsTab() {
  const router = useRouter();
  const { data, isLoading, error, refetch } = useProjects();
  const projects = data || [];
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [period, setPeriod] = useState<Period>('Year');
  const [page, setPage] = useState(1);

  const inPeriod = projects.filter(
    (p) => period === 'All' || dayjs(p.startDate || p.createdAt).isSame(dayjs(), period === 'Year' ? 'year' : 'month'),
  );
  const total = inPeriod.length;
  const count = (fn: (p: Project) => boolean) => inPeriod.filter(fn).length;
  const overall = total ? Math.round(inPeriod.reduce((n, p) => n + (p.progress || 0), 0) / total) : 0;
  const segments = [
    { label: 'In Progress', value: count(active), color: palette.blue },
    { label: 'Completed', value: count((p) => p.status === 'Completed'), color: palette.green },
    { label: 'On Hold', value: count((p) => p.status === 'On Hold'), color: palette.yellow },
    { label: 'Cancelled', value: count((p) => p.status === 'Cancelled'), color: palette.red },
  ];

  const q = search.toLowerCase().trim();
  const filtered = projects
    .filter((p) => status === 'All' || (status === 'In Progress' ? active(p) : p.status === status))
    .filter((p) => !q || [p.name, p.projectCode, p.id, p.client, p.department, p.leader].some((v) => v?.toLowerCase().includes(q)))
    .sort((a, b) => new Date(a.startDate || '').getTime() - new Date(b.startDate || '').getTime());
  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const current = Math.min(page, pages);
  const shown = filtered.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  const deadlines = projects
    .filter((p) => p.status !== 'Completed' && p.status !== 'Cancelled' && p.deadline)
    .map((p) => ({ ...p, left: dayjs(p.deadline).diff(dayjs(), 'day') }))
    .filter((p) => p.left >= 0)
    .sort((a, b) => a.left - b.left)
    .slice(0, 3);

  const open = (id: string) => router.push(`/(app)/project-details?id=${id}` as any);

  return (
    <>
      <Query loading={isLoading} error={error} hasData={!!data} onRetry={refetch} skeleton={[90, 180, 180]}>
        <SegmentedTabs options={PERIODS} value={period} onChange={setPeriod} />
        <Rise style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <StatTile icon={FolderOpen} value={total} label="Total" />
            <StatTile icon={Clock} value={segments[0].value} label="In progress" tone="sky" />
            <StatTile icon={CircleCheck} value={segments[1].value} label="Completed" tone="green" />
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <StatTile icon={CirclePause} value={segments[2].value} label="On hold" tone="yellow" />
            <StatTile icon={X} value={segments[3].value} label="Cancelled" tone="pink" />
          </View>
        </Rise>

        {total > 0 ? (
          <Rise index={1}>
            <Card title={`Overall progress ${overall}%`}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                <DonutChart data={segments} total={total} />
                <View style={{ flex: 1, gap: 8 }}>
                  {segments.map((s) => (
                    <View key={s.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: s.color }} />
                      <T tabular style={{ flex: 1 }}>{s.label}: {s.value} ({Math.round((s.value / total) * 100)}%)</T>
                    </View>
                  ))}
                </View>
              </View>
            </Card>
          </Rise>
        ) : null}

        <FormField accessibilityLabel="Search projects" placeholder="Search by project name" value={search} onChangeText={(v) => { setSearch(v); setPage(1); }} />
        <SegmentedTabs scroll options={STATUSES} value={status} onChange={(v) => { setStatus(v); setPage(1); }} />

        {shown.length === 0 ? (
          <Card><T muted center>No projects found</T></Card>
        ) : (
          shown.map((p, i) => (
            <Rise key={p.id} index={i + 2}>
              <ProjectCard item={p} tone={TONES[i % TONES.length]} onPress={() => open(p.id)} />
            </Rise>
          ))
        )}

        {pages > 1 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <PrimaryButton small kind="soft" icon={ChevronLeft} title="Previous" disabled={current === 1} onPress={() => setPage(current - 1)} />
            <T muted tabular>{current} / {pages}</T>
            <PrimaryButton small kind="soft" icon={ChevronRight} title="Next" disabled={current === pages} onPress={() => setPage(current + 1)} />
          </View>
        ) : null}

        {deadlines.length ? (
          <Card title="Upcoming deadlines">
            {deadlines.map((p, i) => (
              <ListRow
                key={p.id}
                title={p.name}
                caption={[p.client, dayjs(p.deadline).format('D MMM YYYY')].filter(Boolean).join(' · ')}
                status={`In ${p.left} days`}
                statusTone={p.left <= 7 ? 'pink' : 'yellow'}
                onPress={() => open(p.id)}
                last={i === deadlines.length - 1}
              />
            ))}
          </Card>
        ) : null}
      </Query>
    </>
  );
}
