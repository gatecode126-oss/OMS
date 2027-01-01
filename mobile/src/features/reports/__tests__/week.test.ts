import { inReportWindow, reportWindow } from '../week';

const fmt = (d: Date) => [reportWindow(d).min.format('YYYY-MM-DD'), reportWindow(d).max.format('YYYY-MM-DD')];

describe('reportWindow', () => {
  it('runs Monday to today', () => expect(fmt(new Date(2026, 11, 31))).toEqual(['2026-12-28', '2026-12-31']));
  it('stops at Saturday on a Sunday', () => expect(fmt(new Date(2027, 0, 3))).toEqual(['2026-12-28', '2027-01-02']));
  it('rejects last week and the future', () => {
    const thu = new Date(2026, 11, 31);
    expect(inReportWindow('2026-12-27', thu)).toBe(false);
    expect(inReportWindow('2027-01-01', thu)).toBe(false);
    expect(inReportWindow('2026-12-28', thu)).toBe(true);
  });
});
