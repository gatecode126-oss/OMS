/** Alerts: filters, preferences, read, delete. Layout: design/Alerts.dc.html */
import React, { useState } from 'react';
import { ScrollView, Switch, View } from 'react-native';
import { useRouter } from 'expo-router';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { BellOff, CheckCheck, Settings, Trash2 } from 'lucide-react-native';
import { Card, Empty, ListRow, PrimaryButton, Query, RoundButton, Rise, ScreenScaffold, SegmentedTabs, T } from '../../src/shared/components/ui';
import { BottomSheet } from '../../src/shared/components/Overlay';
import { toast } from '../../src/shared/components/Toast';
import useTheme from '../../src/shared/hooks/useTheme';
import { palette } from '../../src/shared/theme/tokens';
import {
  useDeleteNotification, useMarkAllNotificationsRead, useMarkNotificationRead, useNotificationPreferences,
  useNotifications, useSaveNotificationPreferences, AppNotification,
} from '../../src/features/notifications';
import { categoryOf } from '../../src/features/notifications/categories';
import { decodeHtml } from '../../src/features/notifications/decodeHtml';

dayjs.extend(relativeTime);

const FILTERS = [
  ['all', 'All'], ['unread', 'Unread'], ['important', 'Important'], ['announcement', 'Announcements'], ['task', 'Tasks'],
  ['attendance', 'Attendance'], ['payroll', 'Payroll'], ['leave', 'Leave'], ['meeting', 'Meetings'], ['system', 'System'],
].map(([value, label]) => ({ value, label }));

const PREFERENCES = [
  ['messages', 'Direct and group messages'], ['mentions', 'Mentions and replies'], ['announcements', 'Company announcements'],
  ['tasks', 'Task assignments'], ['meetings', 'Meeting invites'], ['system', 'System alerts'],
];

const isRead = (n: AppNotification) => n.isRead ?? n.read ?? false;

const groupOf = (createdAt: string) => {
  const days = dayjs().startOf('day').diff(dayjs(createdAt).startOf('day'), 'day');
  return days <= 0 ? 'Today' : days === 1 ? 'Yesterday' : days < 7 ? 'This week' : days < 14 ? 'Last week' : 'Earlier';
};

export default function NotificationsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [filter, setFilter] = useState('all');
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [prefError, setPrefError] = useState<string | null>(null);

  const { data, isLoading, error, refetch } = useNotifications();
  const { mutate: markAll } = useMarkAllNotificationsRead();
  const { mutate: markRead } = useMarkNotificationRead();
  const { mutate: remove } = useDeleteNotification();
  const { data: prefs = {} } = useNotificationPreferences();
  const { mutate: savePrefs } = useSaveNotificationPreferences();

  const all = data || [];
  const unread = all.filter((n) => !isRead(n)).length;
  const items = all.filter((n) => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !isRead(n);
    if (filter === 'important') return n.priority === 'high';
    return n.category?.toLowerCase() === filter || n.type?.toLowerCase() === filter;
  });
  const groups = ['Today', 'Yesterday', 'This week', 'Last week', 'Earlier']
    .map((name) => [name, items.filter((n) => groupOf(n.createdAt) === name)] as const)
    .filter(([, list]) => list.length);

  const open = (n: AppNotification) => {
    if (!isRead(n)) markRead(n.id);
    router.push(`/notifications/${n.id}` as any);
  };
  const del = (n: AppNotification) => {
    remove(n.id);
    toast.info('Notification removed');
  };

  return (
    <ScreenScaffold title="Alerts" onRefresh={refetch}>
      <SegmentedTabs scroll options={FILTERS} value={filter} onChange={setFilter} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
        <T v="section" style={{ flex: 1 }}>{data ? `${unread} unread` : ''}</T>
        {unread > 0 && <PrimaryButton small kind="soft" icon={CheckCheck} title="Mark all read" onPress={() => markAll()} style={{ minHeight: 48 }} />}
        <RoundButton label="Notification settings" onPress={() => setPrefsOpen(true)}>
          <Settings size={20} color={colors.text} />
        </RoundButton>
      </View>

      <Query loading={isLoading} error={error} hasData={!!data} onRetry={refetch} skeleton={[90, 90, 90]}>
        {!items.length ? (
          <Empty icon={BellOff} title="No notifications" detail="You don't have any alerts in this category." />
        ) : (
          groups.map(([name, list], g) => (
            <Rise key={name} index={g}>
              <Card title={name}>
                {list.map((n, i) => {
                  const [icon] = categoryOf(n.category || n.type);
                  const announcement = n.category?.toLowerCase() === 'announcement' || n.type?.toLowerCase() === 'broadcast';
                  return (
                    <View key={n.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <View style={{ flex: 1 }}>
                        <ListRow
                          icon={icon}
                          tone={announcement ? 'yellow' : !isRead(n) ? 'sky' : undefined}
                          title={decodeHtml(n.title)}
                          caption={`${decodeHtml(n.message)}\n${dayjs(n.createdAt).fromNow()}${isRead(n) ? '' : ' · Unread'}${n.priority === 'high' ? ' · Important' : ''}`}
                          onPress={() => open(n)}
                          last={i === list.length - 1}
                        />
                      </View>
                      <RoundButton label={`Delete ${decodeHtml(n.title)}`} onPress={() => del(n)}>
                        <Trash2 size={18} color={colors.textMuted} />
                      </RoundButton>
                    </View>
                  );
                })}
              </Card>
            </Rise>
          ))
        )}
      </Query>

      <BottomSheet visible={prefsOpen} onClose={() => setPrefsOpen(false)} title="Notification settings">
        <ScrollView style={{ maxHeight: 420 }}>
          {prefError ? <T color={colors.danger} accessibilityLiveRegion="polite">{prefError}</T> : null}
          {PREFERENCES.map(([key, label]) => {
            const on = prefs[key] ?? true;
            return (
              <View key={key} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52 }}>
                <T v="row" style={{ flex: 1 }}>{label}</T>
                <Switch
                  accessibilityLabel={label}
                  value={on}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor={palette.white}
                  onValueChange={() => {
                    setPrefError(null);
                    savePrefs({ [key]: !on }, { onError: (err: any) => setPrefError(err.message || 'Failed to update preferences. Try again.') });
                  }}
                />
              </View>
            );
          })}
        </ScrollView>
      </BottomSheet>
    </ScreenScaffold>
  );
}
