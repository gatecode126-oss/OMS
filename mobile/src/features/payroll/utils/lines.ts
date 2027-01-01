import { formatINR } from '../../../shared/utils/format';
import type { PayrollRecord } from '../../profile/types';

export const money = (v?: number | null) => (v === undefined || v === null ? '–' : formatINR(v));
export const statusLabel = (s?: string) => (s === 'Released' ? 'Paid' : s || '');

const EARNINGS = [
  ['basicSalary', 'Basic salary'], ['hra', 'House rent allowance'], ['travel', 'Travel allowance'],
  ['medical', 'Medical allowance'], ['special', 'Special allowance'], ['bonusAmount', 'Bonus'],
  ['overtimeAmount', 'Overtime'], ['reimbursementAmount', 'Reimbursements'],
] as const;

const DEDUCTIONS = [
  ['pf', 'Provident fund (PF)'], ['esi', 'ESI'], ['pt', 'Professional tax'], ['tds', 'Income tax (TDS)'],
  ['lateDeductions', 'Late arrival'], ['leaveDeductions', 'Leave deduction'],
  ['loanEMI', 'Loan EMI'], ['advanceDeduct', 'Advance recovery'],
] as const;

export interface PayLine { key: string; label: string; value: number }

/** Only amounts the server returned; nothing is derived. */
export const payLines = (slip: PayrollRecord) => {
  const pick = (defs: readonly (readonly [string, string])[]): PayLine[] =>
    defs
      .map(([key, label]) => ({ key, label, value: (slip as any)[key] as number }))
      .filter((l) => l.value > 0 || (l.key === 'basicSalary' && l.value === 0));
  const deductions = pick(DEDUCTIONS);
  // statutoryDeductions is the PF+ESI+PT+TDS total, so only show it when none of those came through.
  if ((slip.statutoryDeductions ?? 0) > 0 && !deductions.some((l) => ['pf', 'esi', 'pt', 'tds'].includes(l.key))) {
    deductions.unshift({ key: 'statutoryDeductions', label: 'Statutory deductions', value: slip.statutoryDeductions! });
  }
  return { earnings: pick(EARNINGS), deductions };
};
