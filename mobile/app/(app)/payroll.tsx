/** Salary: current slip and history. Layout: design/Payroll.dc.html */
import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { Download, IndianRupee } from 'lucide-react-native';
import { Card, Empty, ListRow, PrimaryButton, Query, RoundButton, Rise, ScreenScaffold, T } from '../../src/shared/components/ui';
import useTheme from '../../src/shared/hooks/useTheme';
import { HIDDEN, SlipHero, SlipLines } from '../../src/features/payroll/components/Slip';
import { useMyPayroll } from '../../src/features/payroll/hooks/usePayrollData';
import { money, statusLabel } from '../../src/features/payroll/utils/lines';
import { downloadPayslipFile } from '../../src/features/payroll/utils/payslipDownloader';

export default function PayrollScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { data, isLoading, error, refetch } = useMyPayroll();
  const [show, setShow] = useState(false);
  const payments = data?.payments || [];
  const [current, ...history] = payments;

  return (
    <ScreenScaffold title="Salary" onRefresh={refetch}>
      <Query loading={isLoading} error={error} hasData={!!data} onRetry={refetch} skeleton={[140, 220, 160]}>
        {!current ? (
          <Empty icon={IndianRupee} title="No payslips yet" detail="No salary records have been processed for you." />
        ) : (
          <>
            <Rise><SlipHero slip={current} show={show} onToggle={() => setShow(!show)} /></Rise>
            <SlipLines slip={current} show={show} />
            <PrimaryButton icon={Download} title={`Download ${current.month || ''} slip`} onPress={() => downloadPayslipFile(current)} />
            <PrimaryButton kind="soft" title="View details and share" onPress={() => router.push({ pathname: '/payroll-details', params: { slipId: current.id } } as any)} />
            {history.length > 0 && (
              <Rise index={3}>
                <Card title="History">
                  {history.map((slip, i) => (
                    <ListRow
                      key={slip.id || i}
                      title={`${slip.month || ''} ${slip.year || ''}`}
                      caption={[show ? money(slip.netSalary) : HIDDEN, statusLabel(slip.status)].filter(Boolean).join(' · ')}
                      onPress={() => router.push({ pathname: '/payroll-details', params: { slipId: slip.id } } as any)}
                      last={i === history.length - 1}
                      right={
                        <RoundButton label={`Download ${slip.month} slip`} onPress={() => downloadPayslipFile(slip)}>
                          <Download size={18} color={colors.text} />
                        </RoundButton>
                      }
                    />
                  ))}
                </Card>
              </Rise>
            )}
            <T v="caption" muted center>Tap a month for its full breakdown.</T>
          </>
        )}
      </Query>
    </ScreenScaffold>
  );
}
