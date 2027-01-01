/** About the app. */
import React from 'react';
import { Linking } from 'react-native';
import Constants from 'expo-constants';
import { ExternalLink } from 'lucide-react-native';
import { ListRow, ScreenScaffold } from '../../../src/shared/components/ui';
import useBranding from '../../../src/shared/hooks/useBranding';
import { InfoCard, InfoRow } from '../../../src/features/profile';

const LINKS = [
  ['Privacy policy', 'https://gatecodeoms.com/privacy'],
  ['Terms and conditions', 'https://gatecodeoms.com/terms'],
];

export default function AboutScreen() {
  const { branding } = useBranding();
  return (
    <ScreenScaffold title="About">
      <InfoCard title="Application">
        <InfoRow label="Name" value={Constants.expoConfig?.name} />
        <InfoRow label="Version" value={Constants.expoConfig?.version} />
        {branding?.companyName ? <InfoRow label="Company" value={branding.companyName} /> : null}
      </InfoCard>
      <InfoCard title="Legal">
        {LINKS.map(([title, url], i) => (
          <ListRow key={url} icon={ExternalLink} title={title} onPress={() => Linking.openURL(url).catch(() => {})} last={i === LINKS.length - 1} />
        ))}
      </InfoCard>
    </ScreenScaffold>
  );
}
