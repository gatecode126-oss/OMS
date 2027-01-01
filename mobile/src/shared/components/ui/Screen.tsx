import React, { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StatusBar, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bell, ChevronLeft } from 'lucide-react-native';
import useTheme from '../../hooks/useTheme';
import useAuthStore from '../../store/authStore';
import { useNotificationsUnreadCount } from '../../../features/notifications';
import { elevation, gradients, layout, palette } from '../../theme/tokens';
import { Gradient } from './Gradient';
import { Press } from './Motion';
import { T } from './Text';

const initials = (name?: string) => (name || '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

export const RoundButton: React.FC<{ label: string; onPress: () => void; children: React.ReactNode }> = ({ label, onPress, children }) => {
  const { colors } = useTheme();
  return (
    <Press onPress={onPress} accessibilityLabel={label} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', boxShadow: elevation.card }}>
      {children}
    </Press>
  );
};

const HeaderActions = () => {
  const router = useRouter();
  const { colors } = useTheme();
  const user = useAuthStore((s) => s.user);
  const { data: unread = 0 } = useNotificationsUnreadCount();
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <RoundButton label={`Notifications, ${unread} unread`} onPress={() => router.push('/notifications' as any)}>
        <Bell size={22} color={colors.text} />
        {unread > 0 && (
          <View style={{ position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 3, backgroundColor: palette.red, alignItems: 'center', justifyContent: 'center' }}>
            <T v="label" size={10} weight="bold" color={palette.white} maxFontSizeMultiplier={1}>{unread > 99 ? '99+' : unread}</T>
          </View>
        )}
      </RoundButton>
      <Press onPress={() => router.push('/profile' as any)} accessibilityLabel={`Profile: ${user?.name || ''}`} style={{ width: 48, height: 48, borderRadius: 24, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: gradients.blue[1] }}>
        <Gradient colors={gradients.blue} kind="diagonal" />
        <T v="row" weight="bold" color={palette.white} maxFontSizeMultiplier={1.2}>{initials(user?.name)}</T>
      </Press>
    </View>
  );
};

export const AppHeader: React.FC<{ title: string; subtitle?: string; back?: boolean; onBack?: () => void }> = ({ title, subtitle, back = true, onBack }) => {
  const router = useRouter();
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 4, minHeight: 48 }}>
      {back && (
        <RoundButton label="Back" onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/(app)/(tabs)' as any)))}>
          <ChevronLeft size={22} color={colors.text} strokeWidth={2.4} />
        </RoundButton>
      )}
      <View style={{ flex: 1 }}>
        <T v={back ? 'title' : 'greeting'} numberOfLines={1} adjustsFontSizeToFit accessibilityRole="header">{title}</T>
        {subtitle ? <T v="caption" muted numberOfLines={1}>{subtitle}</T> : null}
      </View>
      <HeaderActions />
    </View>
  );
};

const NAV = [
  { label: 'Home', href: '/(app)/(tabs)', match: /^\/($|notifications)/ },
  { label: 'Time', href: '/(app)/(tabs)/attendance', match: /^\/attendance/ },
  { label: 'Leave', href: '/(app)/(tabs)/leave', match: /^\/(leave|apply-leave)/ },
  { label: 'Work', href: '/(app)/(tabs)/work', match: /^\/(work|task|project|report)/ },
];

export const BottomNav = () => {
  const router = useRouter();
  const path = usePathname();
  const insets = useSafeAreaInsets();
  const active = NAV.findIndex((n) => n.match.test(path));
  return (
    <View style={{ flexDirection: 'row', gap: 2, backgroundColor: palette.ink, borderRadius: 30, padding: 5, marginBottom: insets.bottom + 20 }}>
      {NAV.map((n, i) => (
        <Press
          key={n.label}
          accessibilityRole="tab"
          accessibilityState={{ selected: i === active }}
          onPress={() => i !== active && router.navigate(n.href as any)}
          style={{ flex: 1, minHeight: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: i === active ? palette.white : 'transparent' }}
        >
          <T v="row" size={13} color={i === active ? palette.ink : palette.white} maxFontSizeMultiplier={1.2} numberOfLines={1}>{n.label}</T>
        </Press>
      ))}
    </View>
  );
};

/** Background, safe areas, header, scroll, bottom nav. */
export const ScreenScaffold: React.FC<{
  title?: string;
  subtitle?: string;
  back?: boolean;
  onBack?: () => void;
  onRefresh?: () => Promise<unknown> | void;
  nav?: boolean;
  /** false when the child owns scrolling (lists). */
  scroll?: boolean;
  children: React.ReactNode;
  /** Pinned above the nav, outside the scroll. */
  footer?: React.ReactNode;
}> = ({ title, subtitle, back, onBack, onRefresh, nav = true, scroll = true, children, footer }) => {
  const insets = useSafeAreaInsets();
  const { isDark } = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const refresh = useCallback(async () => {
    setRefreshing(true);
    try { await onRefresh?.(); } finally { setRefreshing(false); }
  }, [onRefresh]);
  // The nav floats over the content, so whatever is last keeps clear of it (58 bar + 20 margin).
  const navSpace = nav ? 78 + insets.bottom : Math.max(insets.bottom, 10);
  const content = { paddingHorizontal: layout.screenH, paddingBottom: layout.gap + (footer ? 0 : navSpace), gap: layout.gap };

  return (
    <View style={{ flex: 1 }}>
      <Gradient colors={gradients.background[isDark ? 'dark' : 'light']} />
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />
      <KeyboardAvoidingView style={{ flex: 1, paddingTop: insets.top + 8, gap: layout.gap }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {title !== undefined && (
          <View style={{ paddingHorizontal: layout.screenH }}>
            <AppHeader title={title} subtitle={subtitle} back={back} onBack={onBack} />
          </View>
        )}
        {scroll ? (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={[content, { flexGrow: 1 }]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={refresh} /> : undefined}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[content, { flex: 1 }]}>{children}</View>
        )}
        {footer ? <View style={{ paddingHorizontal: layout.screenH, marginBottom: navSpace }}>{footer}</View> : null}
        {nav ? <View pointerEvents="box-none" style={{ position: 'absolute', left: layout.screenH, right: layout.screenH, bottom: 0 }}><BottomNav /></View> : null}
      </KeyboardAvoidingView>
    </View>
  );
};
