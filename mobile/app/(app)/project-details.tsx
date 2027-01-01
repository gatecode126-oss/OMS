/** Project details (read only), in the Projects screen's visual language. */
import React, { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import dayjs from 'dayjs';
import { Archive, CircleAlert, CircleCheck, Clock, File, FileSpreadsheet, FileText, ListTodo, Square } from 'lucide-react-native';
import { Card, Empty, ListRow, Press, ProgressBar, Query, Rise, ScreenScaffold, SegmentedTabs, StatTile, StatusPill, T } from '../../src/shared/components/ui';
import { Avatar } from '../../src/shared/components/Avatar';
import { palette } from '../../src/shared/theme/tokens';
import { useProjectDetails } from '../../src/features/projects/hooks/useProjectsData';
import { ProjectTask } from '../../src/features/projects/types';

type Tab = 'overview' | 'team_tasks' | 'docs_files';
const TABS: { label: string; value: Tab }[] = [
  { label: 'Overview', value: 'overview' },
  { label: 'Team & tasks', value: 'team_tasks' },
  { label: 'Docs', value: 'docs_files' },
];

const date = (d?: string) => (d ? dayjs(d).format('D MMM YYYY') : '–');
const done = (t: ProjectTask) => t.completed || t.status === 'Completed' || t.status === 'Done';
const docIcon = (type = '') => {
  const t = type.toLowerCase();
  if (t.includes('pdf')) return FileText;
  if (/xls|sheet|csv/.test(t)) return FileSpreadsheet;
  if (/zip|rar|compressed/.test(t)) return Archive;
  return File;
};

function TaskRows({ tasks, empty }: { tasks: ProjectTask[]; empty: string }) {
  if (!tasks.length) return <T muted>{empty}</T>;
  return (
    <>
      {tasks.map((t, i) => (
        <ListRow
          key={t.id}
          icon={done(t) ? CircleCheck : Square}
          title={t.title}
          caption={[t.assigneeName, t.dueDate ? `Due ${date(t.dueDate)}` : '', t.priority].filter(Boolean).join(' · ')}
          status={t.status}
          last={i === tasks.length - 1}
        />
      ))}
    </>
  );
}

export default function ProjectDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: project, isLoading, error, refetch } = useProjectDetails(id || '');
  const [tab, setTab] = useState<Tab>('overview');
  const [expanded, setExpanded] = useState(false);

  const tasks = project?.tasks || [];
  const completed = tasks.filter(done).length;
  const overdue = tasks.filter((t) => !done(t) && t.dueDate && new Date(t.dueDate) < new Date()).length;
  const duration = project?.deadline && project.startDate ? dayjs(project.deadline).diff(dayjs(project.startDate), 'day') : 0;
  const members = project?.members || [];

  return (
    <ScreenScaffold title="Project" subtitle="View only" onRefresh={refetch}>
      <Query loading={isLoading} error={error} hasData={!!project} onRetry={refetch} skeleton={[200, 90, 200]}>
        {!project ? (
          <Empty title="Project not found" action="Try again" onAction={refetch} />
        ) : (
          <>
            <Rise>
              <Card tone="yellow" style={{ gap: 6 }}>
                <T v="caption" color={palette.ink}>{[project.projectCode || project.id, project.client, project.department].filter(Boolean).join(' · ')}</T>
                <T size={26} weight="bold" color={palette.ink}>{project.name}</T>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  <StatusPill label={project.status} />
                  {project.priority ? <StatusPill label={`${project.priority} priority`} /> : null}
                </View>
                <T color={palette.ink} tabular>Start {date(project.startDate)} · End {date(project.deadline)}{duration ? ` · ${duration} days` : ''}</T>
                <ProgressBar value={project.progress || 0} color={palette.ink} track={palette.white} />
                <T color={palette.ink} tabular>{project.progress || 0}% overall progress</T>
              </Card>
            </Rise>

            <Rise index={1}>
              <Card title="Description">
                <T muted numberOfLines={expanded ? undefined : 3}>{project.description || 'No description provided.'}</T>
                {(project.description?.length || 0) > 120 ? (
                  <Press onPress={() => setExpanded(!expanded)} style={{ minHeight: 48, justifyContent: 'center' }}>
                    <T v="row">{expanded ? 'Read less' : 'Read more'}</T>
                  </Press>
                ) : null}
              </Card>
            </Rise>

            <SegmentedTabs options={TABS} value={tab} onChange={setTab} />

            {tab === 'overview' ? (
              <>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <StatTile icon={ListTodo} value={tasks.length} label="Tasks" />
                  <StatTile icon={CircleCheck} value={completed} label="Completed" tone="green" />
                  <StatTile icon={Clock} value={tasks.length - completed} label="Pending" tone="sky" />
                  <StatTile icon={CircleAlert} value={overdue} label="Overdue" tone="pink" />
                </View>
                {project.milestonesTotal ? (
                  <Card title="Milestones">
                    <T muted tabular style={{ marginBottom: 8 }}>{project.milestonesCompleted || 0} of {project.milestonesTotal} completed</T>
                    <ProgressBar value={((project.milestonesCompleted || 0) / project.milestonesTotal) * 100} />
                  </Card>
                ) : null}
                <Card title="Recent tasks">
                  <TaskRows tasks={tasks.slice(0, 3)} empty="No tasks assigned to this project." />
                </Card>
              </>
            ) : null}

            {tab === 'team_tasks' ? (
              <>
                <Card title="Team">
                  {project.manager ? <ListRow title={project.manager} caption="Project manager" /> : null}
                  {project.leader ? <ListRow title={project.leader} caption="Team leader" /> : null}
                  {!members.length ? <T muted>No members listed.</T> : null}
                  {members.map((m, i) => (
                    <ListRow key={i} title={m} right={<Avatar name={m} size={32} />} last={i === members.length - 1} />
                  ))}
                </Card>
                <Card title={`Tasks (${completed}/${tasks.length})`}>
                  <TaskRows tasks={tasks} empty="No tasks created yet." />
                </Card>
              </>
            ) : null}

            {tab === 'docs_files' ? (
              <Card title="Documents">
                {!project.documents?.length ? <T muted>No documents uploaded to this project.</T> : null}
                {project.documents?.map((d, i) => (
                  <ListRow
                    key={i}
                    icon={docIcon(d.type)}
                    title={d.name}
                    caption={[d.size, d.uploadedBy ? `Uploaded by ${d.uploadedBy}` : ''].filter(Boolean).join(' · ') || undefined}
                    last={i === project.documents.length - 1}
                  />
                ))}
              </Card>
            ) : null}
          </>
        )}
      </Query>
    </ScreenScaffold>
  );
}
