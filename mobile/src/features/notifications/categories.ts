import { Bell, CalendarDays, Fingerprint, IndianRupee, LucideIcon, Megaphone, Settings, SquareCheck, Users } from 'lucide-react-native';

const map: Record<string, [LucideIcon, string]> = {
  leave: [CalendarDays, 'Leave alert'],
  attendance: [Fingerprint, 'Attendance alert'],
  payroll: [IndianRupee, 'Payroll and salary'],
  task: [SquareCheck, 'Task assignment'],
  announcement: [Megaphone, 'Company announcement'],
  broadcast: [Megaphone, 'Company announcement'],
  meeting: [Users, 'Meeting invite'],
  system: [Settings, 'System alert'],
};

export const categoryOf = (category?: string): [LucideIcon, string] => map[category?.toLowerCase() || ''] ?? [Bell, 'General alert'];
