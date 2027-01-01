import dayjs from 'dayjs';
import { correctionPayload, dayInfo } from '../components/day';

const record = { date: '2026-12-01', punchIn: '10:48', punchOut: '--:--', status: 'Late' } as any;

test('day status', () => {
  const now = dayjs('2026-12-31');
  expect(dayInfo('2026-12-01', record, undefined, now).kind).toBe('error');
  expect(dayInfo('2026-12-22', undefined, undefined, now).kind).toBe('absent');
  expect(dayInfo('2026-12-31', undefined, undefined, now).kind).toBe('open');
  expect(dayInfo('2026-12-26', undefined, undefined, now).kind).toBe('off');
});

test('correction keeps the other punch', () => {
  expect(correctionPayload({ date: record.date, type: 'Out', time: '18:30', reason: 'x', record })).toMatchObject({
    correctionType: 'Missing Punch Out',
    requestedPunchIn: '10:48',
    requestedPunchOut: '18:30',
    requestedStatus: 'Present',
  });
});
