import React from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StatusBar, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import useTheme from '../../../shared/hooks/useTheme';
import useBranding from '../../../shared/hooks/useBranding';
import { Logo } from '../../../shared/components/Logo';
import { Gradient } from '../../../shared/components/ui/Gradient';
import { T } from '../../../shared/components/ui/Text';
import { gradients, layout } from '../../../shared/theme/tokens';

/** Background and tenant branding shared by the signed-out screens. */
export const AuthShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isDark } = useTheme();
  const { companyName, logoUrl } = useBranding();
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1 }}>
      <Gradient colors={isDark ? gradients.background.dark : gradients.background.light} />
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            gap: 24,
            paddingTop: insets.top + layout.screenV,
            paddingBottom: insets.bottom + layout.screenV,
            paddingHorizontal: layout.screenH,
          }}
        >
          <View style={{ alignItems: 'center', gap: 12 }}>
            {logoUrl ? (
              <Image source={{ uri: logoUrl }} style={{ width: 88, height: 88 }} resizeMode="contain" accessibilityLabel={`${companyName} logo`} />
            ) : (
              <Logo variant="primary" size={72} />
            )}
            <T v="title" center accessibilityRole="header">{companyName}</T>
          </View>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};
