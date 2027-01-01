import React, { useEffect } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { CircleAlert, Inbox, LucideIcon, WifiOff } from 'lucide-react-native';
import useTheme from '../../hooks/useTheme';
import useOfflineStore from '../../store/offlineStore';
import { corner } from '../../theme/tokens';
import { Card, IconChip } from './Cards';
import { PrimaryButton } from './Controls';
import { T } from './Text';

const Block: React.FC<{ height: number; style?: StyleProp<ViewStyle> }> = ({ height, style }) => {
  const { colors } = useTheme();
  const o = useSharedValue(1);
  useEffect(() => { o.value = withRepeat(withTiming(0.45, { duration: 800 }), -1, true); }, [o]);
  const fade = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ height, borderRadius: corner.card, backgroundColor: colors.surface }, fade, style]} />;
};

/** Loading placeholder shaped like the content: one block per card height. */
export const Skeletons: React.FC<{ rows?: number[] }> = ({ rows = [120, 90, 200] }) => (
  <View style={{ gap: 14 }} accessibilityLabel="Loading" accessibilityRole="progressbar">
    {rows.map((h, i) => <Block key={i} height={h} />)}
  </View>
);

const Message: React.FC<{ icon: LucideIcon; title: string; detail?: string; action?: string; onAction?: () => void }> = ({ icon, title, detail, action, onAction }) => (
  <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
    <IconChip icon={icon} size={44} />
    <T v="section" center>{title}</T>
    {detail ? <T muted center>{detail}</T> : null}
    {action && onAction ? <PrimaryButton small title={action} onPress={onAction} style={{ marginTop: 6 }} /> : null}
  </Card>
);

export const Empty: React.FC<{ title: string; detail?: string; action?: string; onAction?: () => void; icon?: LucideIcon }> = ({ icon = Inbox, ...p }) => (
  <Message icon={icon} {...p} />
);

export const Failed: React.FC<{ title?: string; detail?: string; onRetry: () => void }> = ({ title = 'Could not load', detail, onRetry }) => {
  const online = useOfflineStore((s) => s.isConnected);
  return (
    <Message
      icon={online ? CircleAlert : WifiOff}
      title={online ? title : 'You are offline'}
      detail={online ? detail : 'Connect to the internet and try again.'}
      action="Try again"
      onAction={onRetry}
    />
  );
};

/** One gate for loading, offline and error, so every screen behaves the same. */
export const Query: React.FC<{ loading?: boolean; error?: unknown; hasData?: boolean; onRetry: () => void; skeleton?: number[]; children: React.ReactNode }> = ({ loading, error, hasData, onRetry, skeleton, children }) => {
  const online = useOfflineStore((s) => s.isConnected);
  if (!hasData && !online) return <Failed onRetry={onRetry} />;
  if (!hasData && loading) return <Skeletons rows={skeleton} />;
  if (!hasData && error) return <Failed detail={(error as Error)?.message} onRetry={onRetry} />;
  return <>{children}</>;
};
