/** Daily work reports, matching what the web portal sends to /api/v1/work-reports. */
import apiClient from '../../shared/services/apiClient';

export interface WorkReport {
  id: string;
  employeeId: string;
  date: string;
  project?: string;
  summary?: string;
  majorAccomplishments?: string;
  tasksAssigned?: number;
  tasksCompleted?: number;
  completedTaskIds?: string[];
  workingHours?: number;
  status: string;
  reviewedBy?: string;
  feedback?: string;
}

export const reportsApi = {
  async list(employeeId: string): Promise<WorkReport[]> {
    const res = await apiClient.get('/api/v1/work-reports', { params: { employeeId } });
    return res.data?.data || [];
  },
  async check(employeeId: string, date: string): Promise<WorkReport | null> {
    const res = await apiClient.get('/api/v1/work-reports/check', { params: { employeeId, date } });
    return res.data?.data || null;
  },
  async create(body: object) {
    return (await apiClient.post('/api/v1/work-reports', body)).data?.data;
  },
  async update(id: string, body: object) {
    return (await apiClient.put(`/api/v1/work-reports/${id}`, body)).data?.data;
  },
};

/** Open tasks of mine due that day and not already in a submitted report (the web's tasksAssigned). */
export const assignedTaskCount = (projects: any[], user: { id?: string; name?: string }, date: string, reports: WorkReport[]) => {
  const norm = (n?: string) => (n || '').trim().replace(/\s+/g, ' ').toLowerCase();
  const name = norm(user.name);
  const sent = new Set(reports.filter((r) => r.status !== 'Draft').flatMap((r) => r.completedTaskIds || []));
  return projects
    .flatMap((p) => p.tasks || [])
    .filter((t: any) => {
      const mine =
        (name && (t.assignedTo?.map(norm).includes(name) || norm(t.assigneeName).includes(name))) ||
        (user.id && (t.assigneeId === user.id || t.assignedToIds?.includes(user.id)));
      return mine && t.dueDate === date && !t.completed && t.status !== 'Completed' && t.status !== 'Done' && !sent.has(t.id);
    }).length;
};
