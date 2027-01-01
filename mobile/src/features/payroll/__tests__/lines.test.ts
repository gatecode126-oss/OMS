import { money, payLines } from '../utils/lines';

describe('payLines', () => {
  it('shows only returned amounts and never derives HRA/PF/TDS', () => {
    const { earnings, deductions } = payLines({ basicSalary: 1000, grossSalary: 2000, totalDeductions: 100 });
    expect(earnings.map((l) => l.key)).toEqual(['basicSalary']);
    expect(deductions).toEqual([]);
  });
  it('does not double count the statutory total', () => {
    expect(payLines({ pf: 50, statutoryDeductions: 50 }).deductions.map((l) => l.key)).toEqual(['pf']);
    expect(payLines({ statutoryDeductions: 50 }).deductions.map((l) => l.key)).toEqual(['statutoryDeductions']);
  });
  it('dashes a missing amount', () => expect(money(undefined)).toBe('–'));
});
