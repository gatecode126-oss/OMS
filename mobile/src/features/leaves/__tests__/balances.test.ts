import { leaveBalances } from '../balances';

describe('leaveBalances', () => {
  const policy: any = { leaveName: 'Paid Leave', defaultDays: 2, maxCarryForward: 1 };
  it('counts only my approved days', () => {
    const [b] = leaveBalances([policy], [
      { employeeId: 'me', type: 'paid leave ', days: 1, status: 'Approved' },
      { employeeId: 'me', type: 'Paid Leave', days: 2, status: 'Pending' },
      { employeeId: 'x', type: 'Paid Leave', days: 5, status: 'Approved' },
    ] as any, 'me');
    expect(b).toMatchObject({ total: 3, used: 1, pending: 2, remaining: 2 });
  });
  it('invents nothing without policies', () => expect(leaveBalances([], [], 'me')).toEqual([]));
});
