/** One payslip: breakdown, PDF export and share. */
import React, { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import dayjs from 'dayjs';
import { Download, Share2 } from 'lucide-react-native';
import { Card, Empty, ListRow, PrimaryButton, Query, Rise, ScreenScaffold, T } from '../../src/shared/components/ui';
import { SlipHero, SlipLines } from '../../src/features/payroll/components/Slip';
import { useMyPayroll } from '../../src/features/payroll/hooks/usePayrollData';
import { downloadPayslipFile, sharePayslipAsPdf } from '../../src/features/payroll/utils/payslipDownloader';

export default function PayrollDetailsScreen() {
  const { slipId } = useLocalSearchParams<{ slipId?: string }>();
  const { data, isLoading, error, refetch } = useMyPayroll();
  const [show, setShow] = useState(false);
  const slip: any = slipId ? data?.payments.find((p) => p.id === slipId) : data?.payments[0];

  const meta = slip
    ? ([
        ['Employee', slip.employeeName],
        ['Updated', slip.updatedAt && dayjs(slip.updatedAt).format('D MMM YYYY')],
        ['Bank', slip.bankName],
        ['Account', slip.bankAccount && (show ? slip.bankAccount : `•••• ${String(slip.bankAccount).slice(-4)}`)],
        ['PAN', slip.pan && (show ? slip.pan : '••••••••••')],
        ['Tax regime', slip.regime],
      ].filter(([, v]) => v) as [string, string][])
    : [];

  return (
    <ScreenScaffold title="Payslip" subtitle={slip ? `${slip.month || ''} ${slip.year || ''}` : undefined} onRefresh={refetch}>
      <Query loading={isLoading} error={error} hasData={!!data} onRetry={refetch} skeleton={[140, 220, 200]}>
        {!slip ? (
          <Empty title="Payslip not found" />
        ) : (
          <>
            <Rise><SlipHero slip={slip} show={show} onToggle={() => setShow(!show)} /></Rise>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <PrimaryButton icon={Download} title="Export PDF" onPress={() => downloadPayslipFile(slip)} style={{ flex: 1 }} />
              <PrimaryButton kind="soft" icon={Share2} title="Share slip" onPress={() => sharePayslipAsPdf(slip)} style={{ flex: 1 }} />
            </View>
            <SlipLines slip={slip} show={show} />
            {meta.length > 0 && (
              <Card title="Details">
                {meta.map(([label, value], i) => (
                  <ListRow key={label} title={label} right={<T style={{ flexShrink: 1, maxWidth: 200 }}>{value}</T>} last={i === meta.length - 1} />
                ))}
              </Card>
            )}
          </>
        )}
      </Query>
    </ScreenScaffold>
  );
}
