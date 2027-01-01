/**
 * @file login.tsx
 * @description Sign-in screen. Validation and error mapping live in useLogin.
 */

import React, { useEffect, useRef, useState } from 'react';
import { Image, Keyboard, KeyboardAvoidingView, ScrollView, StatusBar, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import useTheme from '../../src/shared/hooks/useTheme';
import useBranding from '../../src/shared/hooks/useBranding';
import { useLogin } from '../../src/features/auth/hooks/useLogin';
import { Card } from '../../src/shared/components/ui/Cards';
import { PrimaryButton } from '../../src/shared/components/ui/Controls';
import { Gradient } from '../../src/shared/components/ui/Gradient';
import { Press, Rise } from '../../src/shared/components/ui/Motion';
import { T } from '../../src/shared/components/ui/Text';
import { TextField } from '../../src/shared/components/Input';
import { corner, elevation, gradients, layout, palette } from '../../src/shared/theme/tokens';

const SHOW_COMPANY_CODE = false; // Toggle from backend feature flag in future

const FINGERPRINT = 'M12 11c0 4-1 7-2 9M8.5 18c1-2 1.5-4.500 1.5-7a2 2 0 0 1 4 0c0 3-.3 5-1 7.500M5.500 15c.5-1.500.5-3 .5-4a6 6 0 0 1 12 0c0 2 0 3.500-.3 5M4 8a9 9 0 0 1 16 0';
const MAIL = 'M4 6h16v12H4zM4 7l8 6 8-6';
const LOCK = 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3';

const Glyph: React.FC<{ d: string; size: number; color: string }> = ({ d, size, color }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d={d} />
  </Svg>
);

/** Fingerprint mark with a slow ring. Decoration only; it reads no sensor. */
const Orb = () => {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 1200 }), -1, true, undefined, ReduceMotion.System);
  }, [t]);
  const ring = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.14 * t.value }], opacity: 0.5 * (1 - t.value) }));
  return (
    <View importantForAccessibility="no-hide-descendants" style={{ width: 112, height: 112, borderRadius: 56, backgroundColor: palette.ink, alignItems: 'center', justifyContent: 'center', boxShadow: '0px 10px 24px rgba(10,16,70,0.45)' }}>
      <Animated.View style={[{ position: 'absolute', width: 112, height: 112, borderRadius: 56, borderWidth: 2, borderColor: palette.ringIn }, ring]} />
      <Glyph d={FINGERPRINT} size={52} color={palette.white} />
    </View>
  );
};

export default function LoginScreen() {
  const { colors, isDark } = useTheme();
  const { companyName, logoUrl } = useBranding();
  const insets = useSafeAreaInsets();
  const { form, errors, loginError, loading, success, setField, submit } = useLogin(SHOW_COMPANY_CODE);
  const identifierRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [typing, setTyping] = useState(false);

  // The hero gives up its space to the keyboard so the button stays visible.
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', () => setTyping(true));
    const hidden = Keyboard.addListener('keyboardDidHide', () => setTyping(false));
    return () => { shown.remove(); hidden.remove(); };
  }, []);

  const field = {
    labelStyle: { fontSize: 13, color: colors.text },
    boxStyle: { borderRadius: 16, minHeight: 50, paddingHorizontal: 14, gap: 10 },
    inputStyle: { fontSize: 16 },
    containerStyle: { marginBottom: 0 },
    disabled: loading,
    autoCapitalize: 'none' as const,
    autoCorrect: false,
  };

  return (
    <View style={{ flex: 1 }}>
      <Gradient colors={isDark ? gradients.background.dark : gradients.background.light} />
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />
      <KeyboardAvoidingView behavior="height" style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexGrow: 1,
            gap: layout.gap,
            paddingTop: insets.top + layout.screenV,
            paddingBottom: insets.bottom + layout.screenV,
            paddingHorizontal: layout.screenH,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingHorizontal: 4 }}>
            {logoUrl ? (
              <Image source={{ uri: logoUrl }} style={{ width: 36, height: 36 }} resizeMode="contain" accessibilityLabel={`${companyName} logo`} />
            ) : (
              <View style={{ width: 36, height: 36, borderRadius: corner.chip, backgroundColor: isDark ? palette.white : palette.ink, alignItems: 'center', justifyContent: 'center' }}>
                <T size={14} weight="bold" color={isDark ? palette.ink : palette.white}>{companyName.charAt(0).toUpperCase()}</T>
              </View>
            )}
            <T size={17} weight="bold" style={{ flex: 1 }}>{companyName}</T>
          </View>

          {!typing && (
            <Rise style={{ flexGrow: 1 }}>
              <View style={{ flexGrow: 1, minHeight: 200, borderRadius: corner.hero, boxShadow: elevation.blue, backgroundColor: gradients.blue[1] }}>
                <View style={{ flexGrow: 1, borderRadius: corner.hero, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', gap: 26, paddingVertical: 24, paddingHorizontal: 20 }}>
                  <Gradient colors={gradients.blue} kind="diagonal" />
                  <Orb />
                  <View style={{ alignItems: 'center', gap: 10 }}>
                    <T v="title" center color={palette.white} accessibilityRole="header">Welcome back</T>
                    <T v="caption" size={13} center color={palette.white} style={{ maxWidth: 250 }}>Log in to mark attendance and manage your work.</T>
                  </View>
                </View>
              </View>
            </Rise>
          )}

          <Rise index={2}>
            <Card style={{ paddingVertical: 20, paddingHorizontal: 18, gap: 14 }}>
              {SHOW_COMPANY_CODE && (
                <TextField
                  {...field}
                  label="Company code"
                  value={form.companyCode}
                  onChangeText={(v) => setField('companyCode', v)}
                  autoCapitalize="characters"
                  error={errors.companyCode}
                  returnKeyType="next"
                  onSubmitEditing={() => identifierRef.current?.focus()}
                />
              )}

              <TextField
                {...field}
                ref={identifierRef}
                label="Work email or employee ID"
                placeholder="name@company.com"
                value={form.identifier}
                onChangeText={(v) => setField('identifier', v)}
                keyboardType="email-address"
                autoComplete="email"
                error={errors.identifier}
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
                left={<Glyph d={MAIL} size={20} color={colors.textMuted} />}
              />

              <TextField
                {...field}
                ref={passwordRef}
                label="Password"
                placeholder="Your password"
                value={form.password}
                onChangeText={(v) => setField('password', v)}
                secureTextEntry={!showPassword}
                autoComplete="password"
                error={errors.password}
                returnKeyType="go"
                onSubmitEditing={submit}
                left={<Glyph d={LOCK} size={20} color={colors.textMuted} />}
                right={
                  <Press
                    onPress={() => setShowPassword((v) => !v)}
                    accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                    style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <T size={13} weight="bold" color={isDark ? palette.ringIn : palette.blue}>{showPassword ? 'Hide' : 'Show'}</T>
                  </Press>
                }
              />

              {loginError && (
                <T v="caption" size={13} weight="semibold" color={isDark ? palette.ringOut : palette.red} accessibilityLiveRegion="polite">
                  {loginError.message}
                </T>
              )}

              <PrimaryButton
                kind="blue"
                title={success ? 'Verified' : 'Log in'}
                onPress={submit}
                loading={loading && !success}
                style={[{ minHeight: 54 }, success && { backgroundColor: palette.green }]}
              />
            </Card>
          </Rise>

          <T v="caption" muted center>Login problem? Contact your HR or admin.</T>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
