import dayjs, { Dayjs } from 'dayjs';

/** Server punch times are "HH:mm"; older records may be "h:mm AM" or ISO. */
export const parseTime = (value?: string, day: Dayjs = dayjs()): Dayjs | null => {
  const m = value?.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i);
  if (m) {
    let h = Number(m[1]);
    const half = m[3]?.toUpperCase();
    if (half) h = (h % 12) + (half === 'PM' ? 12 : 0);
    return day.hour(h).minute(Number(m[2])).second(0).millisecond(0);
  }
  return value?.includes('-') && dayjs(value).isValid() ? dayjs(value) : null;
};

export const hhmmss = (seconds: number) => {
  const s = Math.max(0, Math.floor(seconds));
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0')).join(':');
};

/** "09:30 AM - 06:30 PM" to today's start and end, or null when the text is not two times. */
export const parseShift = (text?: string): [Dayjs, Dayjs] | null => {
  const parts = text?.match(/\d{1,2}:\d{2}\s*(?:AM|PM)?/gi);
  if (!parts || parts.length < 2) return null;
  const start = parseTime(parts[0]);
  const end = parseTime(parts[1]);
  return start && end && end.isAfter(start) ? [start, end] : null;
};
