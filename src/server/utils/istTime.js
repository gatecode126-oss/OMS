// Vercel runs in UTC; attendance dates and times are stored as India wall-clock strings.
// shortcut: fixed Asia/Kolkata, read the company timezone setting if a company outside India is added.
export const istNow = (now = new Date()) => {
  const [date, time] = now.toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' }).split(' ');
  return { date, time: time.slice(0, 5) };
};
