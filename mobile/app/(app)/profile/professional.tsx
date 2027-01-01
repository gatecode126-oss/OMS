/** Professional information (read only). */
import React from 'react';
import { Query, ScreenScaffold } from '../../../src/shared/components/ui';
import useAuthStore from '../../../src/shared/store/authStore';
import { useProfile, InfoCard, InfoRow } from '../../../src/features/profile';

export default function ProfessionalInformationScreen() {
  const { data: profile, isLoading, refetch } = useProfile();
  const authUser = useAuthStore((s) => s.user);
  const p = profile || authUser;

  const formatDate = (d?: string) => {
    if (!d) return undefined;
    try { return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }); }
    catch { return d; }
  };

  return (
    <ScreenScaffold title="Professional" onRefresh={refetch}>
      <Query loading={isLoading} hasData={!isLoading} onRetry={refetch}>
        <InfoCard title="Position and role">
          <InfoRow label="Designation" value={p?.designation} />
          <InfoRow label="Grade" value={p?.grade} />
          <InfoRow label="Role" value={p?.role} />
          <InfoRow label="Employment type" value={p?.employmentType} />
        </InfoCard>
        <InfoCard title="Department and team">
          <InfoRow label="Department" value={p?.department} />
          <InfoRow label="Team name" value={p?.teamName} />
          <InfoRow label="Business unit" value={p?.businessUnit} />
          <InfoRow label="Division" value={p?.division} />
        </InfoCard>
        <InfoCard title="Reporting">
          <InfoRow label="Reporting manager" value={p?.reportingManagerName || p?.reportingManager} />
        </InfoCard>
        <InfoCard title="Location and schedule">
          <InfoRow label="Branch" value={p?.branch} />
          <InfoRow label="Office location" value={p?.officeLocation} />
          <InfoRow label="Shift" value={p?.shift} />
          <InfoRow label="Shift timing" value={p?.shiftTiming} />
          <InfoRow label="Current project" value={p?.currentProject} />
        </InfoCard>
        <InfoCard title="Employment timeline">
          <InfoRow label="Joining date" value={formatDate(p?.joiningDate)} />
          <InfoRow label="Confirmation date" value={formatDate(p?.confirmationDate)} />
        </InfoCard>
      </Query>
    </ScreenScaffold>
  );
}
