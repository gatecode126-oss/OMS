/**
 * @file SplashScreen.tsx
 * @description Boot screen: tenant logo and name while fonts and the session load.
 */

import React from 'react';
import { ActivityIndicator, Image, View } from 'react-native';
import useTheme from '../hooks/useTheme';
import useBranding from '../hooks/useBranding';
import { gradients } from '../theme/tokens';
import { Gradient } from './ui/Gradient';
import { ProgressBar } from './ui/Controls';
import { T } from './ui/Text';
import { Logo } from './Logo';

interface SplashScreenProps {
  progressValue?: number; // 0 to 1, shown only when the caller has a real value
  statusText?: string;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ progressValue, statusText }) => {
  const { colors, isDark } = useTheme();
  const { companyName, logoUrl } = useBranding();

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32 }} accessibilityLabel="Loading">
      <Gradient colors={isDark ? gradients.background.dark : gradients.background.light} />
      {logoUrl ? (
        <Image source={{ uri: logoUrl }} style={{ width: 96, height: 96 }} resizeMode="contain" accessibilityLabel={`${companyName} logo`} />
      ) : (
        <Logo variant="primary" size={88} />
      )}
      <T v="title" center>{companyName}</T>
      {progressValue === undefined ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <View style={{ width: 180 }}>
          <ProgressBar value={progressValue * 100} />
        </View>
      )}
      {statusText ? <T muted center>{statusText}</T> : null}
    </View>
  );
};

export default SplashScreen;
