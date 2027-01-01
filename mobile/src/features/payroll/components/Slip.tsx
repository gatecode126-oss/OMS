/** Salary hero and line cards. Layout: design/Payroll.dc.html */
import React from 'react';
import { View } from 'react-native';
import {
  AlarmClock, Award, Banknote, CalendarCheck, CalendarX, Car, Eye, EyeOff, FileText, Gift, HandCoins,
  HeartPulse, House, Landmark, LucideIcon, PiggyBank, Receipt, ShieldCheck, ShieldPlus, Timer, Wallet,
} from 'lucide-react-native';
import { Card, HeroCard, ListRow, PrimaryButton, Rise, T } from '../../../shared/components/ui';
import { palette } from '../../../shared/theme/tokens';
import type { PayrollRecord } from '../../profile/types';
import { money, PayLine, payLines, statusLabel } from '../utils/lines';

const ICONS: Record<string, LucideIcon> = {
  basicSalary: Wallet, hra: House, travel: Car, medical: HeartPulse, special: Gift, bonusAmount: Award,
  overtimeAmount: Timer, reimbursementAmount: Receipt, pf: PiggyBank, esi: ShieldPlus, pt: Landmark,
  tds: FileText, statutoryDeductions: ShieldCheck, lateDeductions: AlarmClock, leaveDeductions: CalendarX,
  loanEMI: Banknote, advanceDeduct: HandCoins,
};

export const HIDDEN = '₹ ••,•••';

export const SlipHero = ({ slip, show, onToggle }: { slip: PayrollRecord; show: boolean; onToggle: () => void }) => (
  <HeroCard>
    <T color={palette.white}>{['Net pay', `${slip.month || ''} ${slip.year || ''}`.trim(), statusLabel(slip.status)].filter(Boolean).join(' · ')}</T>
    <T v="hero" size={40} color={palette.white} tabular numberOfLines={1} adjustsFontSizeToFit>
      {show ? money(slip.netSalary) : HIDDEN}
    </T>
    <PrimaryButton small kind="yellow" icon={show ? EyeOff : Eye} title={show ? 'Hide amounts' : 'Show amounts'} onPress={onToggle} style={{ alignSelf: 'flex-start', marginTop: 8, minHeight: 48 }} />
  </HeroCard>
);

export const SlipLines = ({ slip, show }: { slip: PayrollRecord & { paidLeaveDays?: number; unpaidLeaveDays?: number }; show: boolean }) => {
  const { earnings, deductions } = payLines(slip);
  const amount = (v?: number) => <T v="row" weight="bold" tabular>{show ? money(v) : HIDDEN}</T>;
  const rows = (lines: PayLine[]) => lines.map((l) => <ListRow key={l.key} icon={ICONS[l.key]} title={l.label} right={amount(l.value)} />);
  return (
    <View style={{ gap: 14 }}>
      <Rise index={1}>
        <Card title="Earnings">
          {rows(earnings)}
          <ListRow title="Gross pay" right={amount(slip.grossSalary)} last />
        </Card>
      </Rise>
      <Rise index={2}>
        <Card title="Deductions">
          {rows(deductions)}
          {slip.paidLeaveDays !== undefined ? <ListRow icon={CalendarCheck} title="Paid leave used" right={<T v="row" tabular>{slip.paidLeaveDays} days</T>} /> : null}
          {slip.unpaidLeaveDays ? <ListRow icon={CalendarX} title="Unpaid (LOP) days" right={<T v="row" tabular>{slip.unpaidLeaveDays} days</T>} /> : null}
          <ListRow title="Total deductions" right={amount(slip.totalDeductions)} last />
        </Card>
      </Rise>
    </View>
  );
};
