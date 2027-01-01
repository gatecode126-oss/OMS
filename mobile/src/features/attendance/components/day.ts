import dayjs, { Dayjs } from 'dayjs';
import { parseTime } from '../punch/time';
import { AttendanceRecord, CorrectionPayload, CorrectionRequest } from '../types';

export type DayKind = 'present' | 'late' | 'half' | 'absent' | 'error' | 'holiday' | 'leave' | 'off' | 'upcoming' | 'open';

export const hasTime = (v?: string) => !!parseTime(v);
export const time12 = (v?: string) => parseTime(v)?.format('hh:mm A') ?? '--:--';
const time24 = (v?: string) => parseTime(v)?.format('HH:mm') ?? '--:--';

export const dayInfo = (date: string, record?: AttendanceRecord, holiday?: { name?: string }, now: Dayjs = dayjs()): { kind: DayKind; label: string } => {
  const day = dayjs(date);
  const weekend = day.day() === 0 || day.day() === 6;
  const punchedIn = hasTime(record?.punchIn);
  const punched = punchedIn || hasTime(record?.punchOut);
  const status = (record?.status || '').toLowerCase();

  if (holiday) return { kind: 'holiday', label: 'Holiday' };
  if (status.includes('leave')) return { kind: 'leave', label: 'On leave' };
  if (weekend && !punched) return { kind: 'off', label: 'Weekly off' };
  if (day.isAfter(now, 'day')) return { kind: 'upcoming', label: 'Upcoming' };
  const past = day.isBefore(now, 'day');
  if (past && punchedIn && !hasTime(record?.punchOut)) return { kind: 'error', label: 'Punch error' };
  if (!punched) return past || status === 'absent' ? { kind: 'absent', label: 'Absent' } : { kind: 'open', label: 'Not punched' };
  if (status.includes('late')) return { kind: 'late', label: 'Late' };
  if (status.includes('absent')) return { kind: 'absent', label: 'Absent' };
  if (status.includes('half')) return { kind: 'half', label: 'Half day' };
  return { kind: 'present', label: 'Present' };
};

/** Recorded hours plus break, or time since punch-in while today is still open. */
export const workedMinutes = (record?: AttendanceRecord, now: Dayjs = dayjs()): number | null => {
  const start = parseTime(record?.punchIn);
  if (!record || !start) return null;
  if (record.date === now.format('YYYY-MM-DD') && !hasTime(record.punchOut)) return Math.max(0, now.diff(start, 'minute'));
  const m = record.breakTime?.match(/(?:(\d+)\s*h)?\s*(?:(\d+)\s*m)?/i);
  return Math.round((record.totalHours || 0) * 60) + Number(m?.[1] || 0) * 60 + Number(m?.[2] || 0);
};

export const duration = (mins: number) => `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m`;

export const punchTypeOf = (request: CorrectionRequest): 'In' | 'Out' => (/out/i.test(request.correctionType) ? 'Out' : 'In');

/**
 * Approval writes both requested times onto the attendance record, so the punch
 * that is not being corrected has to be sent along unchanged.
 */
export const correctionPayload = ({ date, type, time, reason, record, request }: {
  date: string;
  type: 'In' | 'Out';
  /** "HH:mm" */
  time: string;
  reason: string;
  record?: AttendanceRecord;
  request?: CorrectionRequest;
}): CorrectionPayload => {
  const current = type === 'In' ? record?.punchIn : record?.punchOut;
  // "Late" and "Absent" are dropped: the server marks Late again from the new punch-in.
  const status: string = record && !['Late', 'Absent'].includes(record.status) ? record.status : 'Present';
  const base = request ?? {
    date,
    correctionType: hasTime(current) ? `Wrong Punch ${type} Time` : `Missing Punch ${type}`,
    requestedPunchIn: time24(record?.punchIn),
    requestedPunchOut: time24(record?.punchOut),
    requestedStatus: status,
    requestedShift: record?.shift || '',
    remarks: '',
  };
  return {
    date: base.date,
    correctionType: base.correctionType,
    requestedPunchIn: type === 'In' ? time : base.requestedPunchIn,
    requestedPunchOut: type === 'Out' ? time : base.requestedPunchOut,
    requestedStatus: base.requestedStatus,
    requestedShift: base.requestedShift,
    remarks: base.remarks,
    reason,
  };
};
