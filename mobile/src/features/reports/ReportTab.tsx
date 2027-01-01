/** Daily work report. Layout: design/Report.dc.html; payload and checks follow the web portal. */
import React, { useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Calendar, Check, FileText } from 'lucide-react-native';
import { Card, Failed, FormField, HeroCard, ListRow, PrimaryButton, Query, Rise, Skeletons, T } from '../../shared/components/ui';
import { toast } from '../../shared/components/Toast';
import useAuthStore from '../../shared/store/authStore';
import useTheme from '../../shared/hooks/useTheme';
import { palette } from '../../shared/theme/tokens';
import { useProjects } from '../../features/projects/hooks/useProjectsData';
import { assignedTaskCount, reportsApi, WorkReport } from '../../features/reports/reports';
import { inReportWindow, reportWindow } from '../../features/reports/week';

function ReportForm({ date, existing, assigned, onDone }: { date: string; existing: WorkReport | null; assigned: number | null; onDone: () => void }) {
  const user = useAuthStore((s) => s.user) as any;
  const [project, setProject] = useState(existing?.project || '');
  const [summary, setSummary] = useState(existing?.summary || '');
  const [error, setError] = useState('');
  const sending = useRef(false);
  const { colors } = useTheme();

  const save = useMutation({
    mutationFn: () => {
      const tasksAssigned = existing?.tasksAssigned || assigned || 0;
      const tasksCompleted = existing?.tasksCompleted || 0;
      const now = new Date().toISOString();
      const body = {
        date,
        project: project.trim(),
        tasksAssigned,
        tasksCompleted,
        summary,
        majorAccomplishments: existing?.majorAccomplishments || '',
        completedTaskIds: existing?.completedTaskIds || [],
        employeeId: user.employeeId || user.id,
        employeeName: user.name || 'Employee',
        department: user.department || 'IT',
        team: user.teamName || 'Operations',
        status: 'Submitted',
        productivityScore: Math.min(100, Math.round((tasksCompleted / Math.max(1, tasksAssigned)) * 100)),
      };
      // History and first submit time only on create, so an update cannot overwrite them.
      return existing
        ? reportsApi.update(existing.id, body)
        : reportsApi.create({
            ...body,
            submittedTime: now,
            approvalHistory: [{ role: 'Employee', user: body.employeeName, action: 'Submitted', timestamp: now, comments: 'Daily report submitted.' }],
          });
    },
    onSuccess: () => {
      toast.success(existing ? 'Daily work report updated' : 'Daily work report submitted');
      onDone();
    },
    onError: (err: any) => {
      setError(err.response?.data?.message || 'Failed to submit work report');
      if (err.response?.status === 409) {
        toast.error(err.response.data?.message || 'A report already exists for this date.');
        onDone();
      }
    },
    onSettled: () => { sending.current = false; },
  });

  const submit = () => {
    if (!inReportWindow(date)) return setError('Report date must be within the current week and not in the future.');
    if (!project.trim()) return setError('Please specify the project name.');
    if (!summary.trim()) return setError("Please describe today's work.");
    if (sending.current) return;
    sending.current = true;
    setError('');
    save.mutate();
  };

  const locked = existing?.status === 'Approved';

  return (
    <View style={{ gap: 10 }}>
      <FormField label="Project" placeholder="Enter project name" value={project} onChangeText={(v) => { setProject(v); setError(''); }} editable={!locked} />
      <FormField label="What did you do today?" placeholder="What did you work on?" value={summary} onChangeText={(v) => { setSummary(v); setError(''); }} multiline editable={!locked} />
      {error ? <T v="caption" color={colors.danger} accessibilityLiveRegion="polite">{error}</T> : null}
      {locked ? (
        <T muted>This report is approved and cannot be edited.</T>
      ) : (
        <PrimaryButton kind="blue" title={existing ? 'Update report' : 'Submit report'} loading={save.isPending || assigned === null} onPress={submit} />
      )}
    </View>
  );
}

export function ReportTab() {
  const user = useAuthStore((s) => s.user);
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const bounds = reportWindow();
  const [date, setDate] = useState(() => reportWindow().max.format('YYYY-MM-DD'));
  const [picker, setPicker] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  const reports = useQuery({ queryKey: ['workReports', 'list', user?.id], queryFn: () => reportsApi.list(user!.id), enabled: !!user?.id });
  const existing = useQuery({ queryKey: ['workReports', 'check', user?.id, date], queryFn: () => reportsApi.check(user!.id, date), enabled: !!user?.id });
  const projects = useProjects();

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['workReports'] });
  const list = [...(reports.data || [])].sort((a, b) => b.date.localeCompare(a.date));
  const todayStr = dayjs().format('YYYY-MM-DD');
  const today = list.find((r) => r.date === todayStr);
  const sentToday = !!today && today.status !== 'Draft';
  const lastSent = list.find((r) => r.status !== 'Draft');
  const assigned = assignedTaskCount(projects.data || [], user || {}, date, list);

  return (
    <>
      <Rise>
        <HeroCard badge={<FileText size={30} color={palette.white} />}>
          <T color={palette.white}>Today, {dayjs().format('D MMMM')}</T>
          <T v="hero" size={28} color={palette.white}>{!reports.data ? '–' : sentToday ? 'Report sent' : 'Report due'}</T>
          {lastSent ? <T color={palette.white}>Last sent {dayjs(lastSent.date).format('D MMM')}</T> : null}
        </HeroCard>
      </Rise>

      <Rise index={1}>
        <Card title={existing.data ? 'Edit report' : 'Daily report'} style={{ gap: 10 }}>
          <FormField label="Report date" value={dayjs(date).format('ddd, D MMM YYYY')} onPress={() => setPicker(true)} right={<Calendar size={16} color={colors.textMuted} />} />
          {picker && (
            <DateTimePicker
              value={dayjs(date).toDate()}
              mode="date"
              minimumDate={bounds.min.toDate()}
              maximumDate={bounds.max.toDate()}
              onChange={(event, d) => {
                setPicker(Platform.OS === 'ios');
                if (event.type !== 'dismissed' && d) setDate(dayjs(d).format('YYYY-MM-DD'));
              }}
            />
          )}
          {existing.isLoading ? (
            <Skeletons rows={[48, 92]} />
          ) : existing.isError && existing.data === undefined ? (
            <Failed detail="Could not check for an existing report." onRetry={existing.refetch} />
          ) : (
            <ReportForm key={`${date}:${existing.data?.id ?? ''}`} date={date} existing={existing.data ?? null} assigned={projects.isLoading ? null : assigned} onDone={refresh} />
          )}
        </Card>
      </Rise>

      <Query loading={reports.isLoading} error={reports.error} hasData={!!reports.data} onRetry={reports.refetch} skeleton={[120]}>
        <Rise index={2}>
          <Card title="Submitted">
            {list.length === 0 ? <T muted>No reports yet</T> : null}
            {list.map((r, i) => (
              <ListRow
                key={r.id}
                icon={Check}
                title={[dayjs(r.date).format('D MMM'), r.project].filter(Boolean).join(' · ')}
                caption={[`${r.tasksCompleted ?? 0}/${r.tasksAssigned ?? 0} tasks`, `${r.workingHours ?? 0} hrs`].join(' · ')}
                status={r.status}
                onPress={() => setOpen(open === r.id ? null : r.id)}
                last={i === list.length - 1}
              >
                {open === r.id ? (
                  <View style={{ width: '100%', gap: 6 }}>
                    {r.summary ? <T>{r.summary}</T> : null}
                    {r.majorAccomplishments ? <T muted>Accomplishments: {r.majorAccomplishments}</T> : null}
                    {r.reviewedBy ? <T v="caption" muted>Reviewed by {r.reviewedBy}</T> : null}
                    {r.feedback ? <T v="caption" muted>Feedback: {r.feedback}</T> : null}
                    {r.status !== 'Approved' && inReportWindow(r.date) ? (
                      <PrimaryButton small kind="soft" title="Edit" onPress={() => setDate(r.date)} />
                    ) : null}
                  </View>
                ) : null}
              </ListRow>
            ))}
          </Card>
        </Rise>
      </Query>
    </>
  );
}
