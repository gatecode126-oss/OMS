import dayjs from 'dayjs';
import { parseTime, hhmmss, parseShift } from '../time';

describe('punch time', () => {
  it('reads 24h and 12h server times', () => {
    expect(parseTime('18:31')!.format('HH:mm')).toBe('18:31');
    expect(parseTime('12:05 AM')!.format('HH:mm')).toBe('00:05');
    expect(parseTime('6:30 PM')!.format('HH:mm')).toBe('18:30');
    expect(parseTime('--:--')).toBeNull();
  });
  it('formats a duration', () => expect(hhmmss(3723)).toBe('01:02:03'));
  it('only accepts a shift with a real end', () => {
    expect(parseShift('09:30 AM - 06:30 PM')![1].diff(dayjs().startOf('day'), 'hour')).toBe(18);
    expect(parseShift('General')).toBeNull();
  });
});
