/** Help and support. No support email or phone is provided by the API, so none is shown. */
import React from 'react';
import { Linking } from 'react-native';
import { ExternalLink } from 'lucide-react-native';
import { PrimaryButton, ScreenScaffold } from '../../../src/shared/components/ui';
import { toast } from '../../../src/shared/components/Toast';
import useBranding from '../../../src/shared/hooks/useBranding';
import { InfoCard, InfoRow } from '../../../src/features/profile';

export default function HelpScreen() {
  const { branding } = useBranding();
  return (
    <ScreenScaffold title="Help" subtitle="Help and support">
      {branding?.companyName ? (
        <InfoCard title="Support">
          <InfoRow label="Contact your HR team at" value={branding.companyName} />
        </InfoCard>
      ) : null}
      <PrimaryButton icon={ExternalLink} title="View FAQ" onPress={() => Linking.openURL('https://gatecodeoms.com/faq').catch(() => toast.error('Could not open the link.'))} />
    </ScreenScaffold>
  );
}
