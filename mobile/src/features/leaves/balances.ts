import { LeavePolicy, LeaveRequest } from './types';

/** Balances from the company's policies and this employee's requests. No policy, no number. */
export const leaveBalances = (policies: LeavePolicy[], requests: LeaveRequest[], employeeId?: string) =>
  policies.map((policy) => {
    const mine = requests.filter(
      (r) => r.employeeId === employeeId && r.type.toLowerCase().trim() === policy.leaveName.toLowerCase().trim(),
    );
    const days = (status: LeaveRequest['status']) => mine.filter((r) => r.status === status).reduce((n, r) => n + (r.days || 0), 0);
    const total = (policy.defaultDays || 0) + (policy.maxCarryForward || 0);
    const used = days('Approved');
    return { policy, total, used, pending: days('Pending'), remaining: Math.max(0, total - used) };
  });
