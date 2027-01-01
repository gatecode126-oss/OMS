import dayjs from 'dayjs';

/** The server accepts Monday to Saturday of this week, never a future day. */
export const reportWindow = (now: Date = new Date()) => {
  const today = dayjs(now).startOf('day');
  const monday = today.subtract((today.day() + 6) % 7, 'day');
  const saturday = monday.add(5, 'day');
  return { min: monday, max: today.isAfter(saturday) ? saturday : today };
};

export const inReportWindow = (date: string, now?: Date) => {
  const { min, max } = reportWindow(now);
  return date >= min.format('YYYY-MM-DD') && date <= max.format('YYYY-MM-DD');
};
