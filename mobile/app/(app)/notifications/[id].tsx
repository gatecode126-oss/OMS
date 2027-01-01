/** One alert with its category action. */
import React, { useEffect } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import dayjs from 'dayjs';
import { Card, Empty, IconChip, PrimaryButton, Query, Rise, ScreenScaffold, StatusPill, T } from '../../../src/shared/components/ui';
import { useMarkNotificationRead, useNotifications } from '../../../src/features/notifications';
import { categoryOf } from '../../../src/features/notifications/categories';
import { decodeHtml } from '../../../src/features/notifications/decodeHtml';

const ACTIONS: Record<string, [string, string]> = {
  leave: ['View leave summary', '/(app)/profile'],
  attendance: ['Check attendance history', '/(app)/attendance-history'],
  task: ['View my tasks', '/(app)/work'],
};

export default function NotificationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data, isLoading, error, refetch } = useNotifications();
  const n = data?.find((x) => x.id === id);
  const { mutate: markRead } = useMarkNotificationRead();

  useEffect(() => {
    if (id && n && !(n.isRead ?? n.read)) markRead(id);
  }, [id, n]);

  const [icon, label] = categoryOf(n?.category || n?.type);
  const action = ACTIONS[n?.category?.toLowerCase() || ''];

  return (
    <ScreenScaffold title="Alert" onRefresh={refetch}>
      <Query loading={isLoading} error={error} hasData={!!data} onRetry={refetch} skeleton={[220]}>
        {!n ? (
          <Empty title="Notification not found" detail="It may have been deleted." action="Go back" onAction={() => router.back()} />
        ) : (
          <>
            <Rise>
              <Card style={{ gap: 10 }}>
                <IconChip icon={icon} size={44} />
                <T v="caption" muted>{label} · {dayjs(n.createdAt).format('D MMMM YYYY · hh:mm A')}</T>
                {n.priority === 'high' ? <View style={{ alignSelf: 'flex-start' }}><StatusPill label="Important" tone="pink" /></View> : null}
                <T v="section">{decodeHtml(n.title)}</T>
                <T size={14}>{decodeHtml(n.message)}</T>
              </Card>
            </Rise>
            {action ? <PrimaryButton title={action[0]} onPress={() => router.push(action[1] as any)} /> : null}
          </>
        )}
      </Query>
    </ScreenScaffold>
  );
}
