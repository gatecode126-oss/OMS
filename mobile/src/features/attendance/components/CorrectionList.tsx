import React from 'react';
import dayjs from 'dayjs';
import { Empty, ListRow, PrimaryButton, Query } from '../../../shared/components/ui';
import { useCorrections } from '../hooks/useCorrections';
import { CorrectionRequest } from '../types';
import { time12 } from './day';
import { Sheet } from './Sheet';

export const CorrectionList: React.FC<{
  visible: boolean;
  onClose: () => void;
  corrections: ReturnType<typeof useCorrections>;
  onEdit: (request: CorrectionRequest) => void;
  onWithdraw: (request: CorrectionRequest) => void;
}> = ({ visible, onClose, corrections, onEdit, onWithdraw }) => (
  <Sheet visible={visible} title="Correction requests" onClose={onClose}>
    <Query loading={corrections.loading} error={corrections.error} hasData={corrections.hasData} onRetry={corrections.refetch} skeleton={[64, 64]}>
      {corrections.requests.length === 0 ? <Empty title="No correction requests" /> : corrections.requests.map((r, i) => {
        const needsInfo = r.status === 'More Information Required';
        const comment = needsInfo ? [...(r.timeline ?? [])].reverse().find((t) => t.action === 'More Info Requested')?.comments : '';
        return (
          <ListRow
            key={r.id}
            last={i === corrections.requests.length - 1}
            title={`${dayjs(r.date).format('ddd, D MMM')} · ${r.correctionType}`}
            caption={[`In ${time12(r.requestedPunchIn)} · Out ${time12(r.requestedPunchOut)}`, r.reason, comment && `Reviewer: ${comment}`].filter(Boolean).join('\n')}
            status={r.status}
          >
            {needsInfo ? <PrimaryButton small kind="soft" title="Edit" onPress={() => onEdit(r)} /> : null}
            {needsInfo || r.status === 'Pending' ? <PrimaryButton small kind="soft" title="Withdraw" onPress={() => onWithdraw(r)} /> : null}
          </ListRow>
        );
      })}
    </Query>
  </Sheet>
);
