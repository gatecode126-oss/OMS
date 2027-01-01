/** Task details (read only), in the Work screen's visual language. */
import React, { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import dayjs from 'dayjs';
import { Paperclip } from 'lucide-react-native';
import { Card, Empty, ListRow, Press, ProgressBar, Query, Rise, ScreenScaffold, StatusPill, T, statusTone } from '../../src/shared/components/ui';
import { useTaskDetails } from '../../src/features/tasks/hooks/useTasksData';

const date = (d?: string) => (d ? dayjs(d).format('D MMM YYYY') : '');

const activityTitle = (action: string, details: string) =>
  (({
    assigned: 'Task assigned',
    accepted: 'Task accepted',
    started: 'Task started',
    comment_added: 'Comment added',
    attachment_uploaded: 'Attachment added',
    progress_updated: 'Progress updated',
  }) as Record<string, string>)[action] || details || 'Activity logged';

export default function TaskDetailsScreen() {
  const { projectId, taskId } = useLocalSearchParams<{ projectId: string; taskId: string }>();
  const { data: task, isLoading, error, refetch } = useTaskDetails(projectId || '', taskId || '');
  const [expanded, setExpanded] = useState(false);

  const assignedAt = task?.activityLog?.find((a) => a.action === 'assigned')?.timestamp;
  const info: [string, string][] = task
    ? ([
        ['Priority', task.priority],
        ['Status', task.status],
        ['Project', task.projectName || ''],
        ['Task ID', task.id],
        ['Assigned to', task.assigneeName],
        ['Assigned by', task.assignedByName || ''],
        ['Created', date(task.createdAt || assignedAt)],
        ['Start date', date(task.startDate)],
        ['Due date', date(task.dueDate)],
        ['Estimated time', task.estimatedHours ? `${task.estimatedHours}h` : ''],
        ['Remarks', task.remarks || ''],
      ] as [string, string][]).filter(([, v]) => v)
    : [];

  return (
    <ScreenScaffold title="Task" onRefresh={refetch}>
      <Query loading={isLoading} error={error} hasData={!!task} onRetry={refetch} skeleton={[140, 90, 200]}>
        {!task ? (
          <Empty title="Task not found" detail="It may have been deleted or moved." action="Try again" onAction={refetch} />
        ) : (
          <>
            <Rise>
              <Card style={{ gap: 8 }}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  <StatusPill label={task.status} tone={statusTone(task.status)} />
                  <StatusPill label={`${task.priority} priority`} tone={statusTone(task.priority)} />
                </View>
                <T v="section" size={22}>{task.title}</T>
                {task.projectName ? <T muted>{task.projectName}</T> : null}
                <ProgressBar value={task.progress || 0} />
                <T v="caption" muted tabular>{task.progress || 0}% complete</T>
              </Card>
            </Rise>

            <Rise index={1}>
              <Card title="Description">
                <T muted numberOfLines={expanded ? undefined : 3}>{task.description || 'No description provided.'}</T>
                {(task.description?.length || 0) > 100 ? (
                  <Press onPress={() => setExpanded(!expanded)} style={{ minHeight: 48, justifyContent: 'center' }}>
                    <T v="row">{expanded ? 'Read less' : 'Read more'}</T>
                  </Press>
                ) : null}
              </Card>
            </Rise>

            <Rise index={2}>
              <Card title="Task information">
                {info.map(([label, value], i) => (
                  <ListRow key={label} title={label} right={<T style={{ flexShrink: 1, maxWidth: '60%' }}>{value}</T>} last={i === info.length - 1} />
                ))}
              </Card>
            </Rise>

            <Rise index={3}>
              <Card title={`Attachments (${task.attachments?.length || 0})`}>
                {!task.attachments?.length ? <T muted>No attachments uploaded.</T> : null}
                {task.attachments?.map((f, i) => (
                  <ListRow key={f.id} icon={Paperclip} title={f.name} caption={f.size || undefined} last={i === task.attachments!.length - 1} />
                ))}
              </Card>
            </Rise>

            <Rise index={4}>
              <Card title={`Comments (${task.comments?.length || 0})`}>
                {!task.comments?.length ? <T muted>No comments yet.</T> : null}
                {task.comments?.map((c, i) => (
                  <ListRow key={c.id} title={c.text} caption={[c.sender, c.time].filter(Boolean).join(' · ')} last={i === task.comments!.length - 1} />
                ))}
              </Card>
            </Rise>

            <Rise index={5}>
              <Card title="Activity">
                {!task.activityLog?.length ? <T muted>No activity logged yet.</T> : null}
                {task.activityLog?.slice().reverse().map((log, i) => (
                  <ListRow
                    key={log.id}
                    title={activityTitle(log.action, log.details)}
                    caption={[log.userName, log.timestamp ? dayjs(log.timestamp).format('D MMM, hh:mm A') : ''].filter(Boolean).join(' · ')}
                    last={i === task.activityLog!.length - 1}
                  />
                ))}
              </Card>
            </Rise>
          </>
        )}
      </Query>
    </ScreenScaffold>
  );
}
