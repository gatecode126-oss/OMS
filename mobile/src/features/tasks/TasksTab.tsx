/** Work: my tasks. Layout: design/Tasks.dc.html */
import React, { useCallback, useState } from 'react';
import { Platform, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import dayjs from 'dayjs';
import { ArrowUpDown, Calendar, CircleAlert, CircleCheck, Clock, ListTodo, Play, X } from 'lucide-react-native';
import { Card, HeroCard, ListRow, Press, PrimaryButton, Query, Rise, SegmentedTabs, StatTile, FormField, T, statusTone } from '../../shared/components/ui';
import { toast } from '../../shared/components/Toast';
import useTheme from '../../shared/hooks/useTheme';
import { palette } from '../../shared/theme/tokens';
import { useMyTasks, useUpdateTaskStatus } from '../../features/tasks/hooks/useTasksData';
import { TaskItem } from '../../features/tasks/types';

const FILTERS = ['All', 'Pending', 'To Do', 'In Progress', 'Completed', 'Overdue', 'Cancelled'].map((f) => ({ label: f, value: f }));
const MATCH: Record<string, string[]> = {
  Pending: ['pending', 'pending acceptance'],
  'To Do': ['to do'],
  'In Progress': ['in progress'],
  Completed: ['completed', 'done'],
  Overdue: ['overdue'],
  Cancelled: ['cancelled'],
};
const PRIORITY = { Urgent: 4, High: 3, Medium: 2, Low: 1 };

export function TasksTab() {
  const router = useRouter();
  const { colors } = useTheme();
  const [date, setDate] = useState(() => dayjs());
  const [picker, setPicker] = useState(false);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'dueDate' | 'priority'>('dueDate');

  const { data, isLoading, isPlaceholderData: stale, error, refetch } = useMyTasks(date.month() + 1, date.year());
  const update = useUpdateTaskStatus();

  useFocusEffect(
    useCallback(() => {
      setDate(dayjs());
      setFilter('All');
      setSearch('');
      setSortBy('dueDate');
    }, []),
  );

  const day = (data?.tasks || []).filter((t) => t.dueDate && dayjs(t.dueDate).isSame(date, 'day'));
  const status = (t: TaskItem) => t.status?.toLowerCase() || '';
  const count = (fn: (t: TaskItem) => boolean) => (data && !stale ? day.filter(fn).length : '–');
  const done = day.filter((t) => t.completed || MATCH.Completed.includes(status(t))).length;
  const q = search.toLowerCase().trim();
  const shown = day
    .filter((t) => filter === 'All' || MATCH[filter].includes(status(t)))
    .filter((t) => !q || [t.title, t.projectName, t.projectId, t.id, t.description].some((v) => v?.toLowerCase().includes(q)))
    .sort((a, b) =>
      sortBy === 'dueDate'
        ? new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
        : (PRIORITY[b.priority] || 0) - (PRIORITY[a.priority] || 0),
    );

  const isToday = date.isSame(dayjs(), 'day');
  const open = (t: TaskItem) => router.push({ pathname: '/task-details' as any, params: { projectId: t.projectId, taskId: t.id } });
  const move = (t: TaskItem) =>
    update.mutate(
      { projectId: t.projectId!, taskId: t.id, status: t.status === 'In Progress' ? 'Completed' : 'In Progress' },
      { onSuccess: () => refetch(), onError: (err: any) => toast.error(err?.message || 'Failed to update status') },
    );

  return (
    <>
      <Query loading={isLoading} error={error} hasData={!!data} onRetry={refetch} skeleton={[110, 90, 90, 160]}>
        <Rise>
          <HeroCard kind="dark" badge={<ListTodo size={30} color={palette.white} />}>
            <T color={palette.white}>{isToday ? 'Tasks today' : `Tasks on ${date.format('D MMM YYYY')}`}</T>
            <T v="hero" size={56} color={palette.white} tabular numberOfLines={1}>{stale ? '–' : day.length}</T>
            <T color={palette.white}>{stale ? 'Loading…' : day.length ? `${Math.round((done / day.length) * 100)}% complete` : 'Nothing assigned'}</T>
          </HeroCard>
        </Rise>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <PrimaryButton small kind="soft" icon={Calendar} title={isToday ? 'Today' : date.format('D MMM YYYY')} onPress={() => setPicker(true)} />
          </View>
          {!isToday ? <PrimaryButton small kind="soft" icon={X} title="Reset" onPress={() => setDate(dayjs())} /> : null}
        </View>
        {picker && (
          <DateTimePicker
            value={date.toDate()}
            mode="date"
            onChange={(event, d) => {
              setPicker(Platform.OS === 'ios');
              if (event.type !== 'dismissed' && d) setDate(dayjs(d));
            }}
          />
        )}

        <Rise index={1} style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <StatTile icon={ListTodo} value={count((t) => ['pending', 'pending acceptance', 'to do'].includes(status(t)))} label="Pending" />
            <StatTile icon={Clock} value={count((t) => status(t) === 'in progress')} label="In progress" tone="sky" onPress={() => setFilter('In Progress')} />
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <StatTile icon={CircleCheck} value={data && !stale ? done : '–'} label="Completed" tone="green" onPress={() => setFilter('Completed')} />
            <StatTile icon={CircleAlert} value={count((t) => status(t) === 'overdue' || (new Date(t.dueDate) < new Date() && !t.completed))} label="Overdue" tone="pink" onPress={() => setFilter('Overdue')} />
          </View>
        </Rise>

        <SegmentedTabs scroll options={FILTERS} value={filter} onChange={setFilter} />

        <FormField
          accessibilityLabel="Search tasks"
          placeholder="Search tasks by title, project"
          value={search}
          onChangeText={setSearch}
          right={
            search ? (
              <Press onPress={() => setSearch('')} accessibilityLabel="Clear search" style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
                <X size={18} color={colors.textMuted} />
              </Press>
            ) : null
          }
        />

        <Rise index={2}>
          <Card
            title={`Tasks (${shown.length})`}
            action={<PrimaryButton small kind="soft" icon={ArrowUpDown} title={sortBy === 'dueDate' ? 'Due date' : 'Priority'} onPress={() => setSortBy(sortBy === 'dueDate' ? 'priority' : 'dueDate')} />}
          >
            {shown.length === 0 ? <T muted>{stale ? 'Loading…' : q ? 'No search results' : 'No tasks for this day'}</T> : null}
            {shown.map((t, i) => (
              <ListRow
                key={t.id}
                title={t.title}
                caption={[t.projectName, t.priority, t.assigneeName, t.dueDate ? dayjs(t.dueDate).format('D MMM YYYY') : ''].filter(Boolean).join(' · ')}
                status={t.status}
                statusTone={statusTone(t.status)}
                onPress={() => open(t)}
                last={i === shown.length - 1}
              >
                <PrimaryButton
                  small
                  kind="soft"
                  icon={t.status === 'In Progress' ? CircleCheck : Play}
                  title={t.status === 'In Progress' ? 'Move to Completed' : 'Move to In Progress'}
                  loading={update.isPending && update.variables?.taskId === t.id}
                  disabled={update.isPending}
                  onPress={() => move(t)}
                />
              </ListRow>
            ))}
          </Card>
        </Rise>

        {day.length ? (
          <Card title="By priority">
            {(['Urgent', 'High', 'Medium', 'Low'] as const).map((p, i) => (
              <ListRow key={p} title={p} right={<T v="section" tabular>{count((t) => t.priority === p)}</T>} last={i === 3} />
            ))}
          </Card>
        ) : null}
      </Query>
    </>
  );
}
