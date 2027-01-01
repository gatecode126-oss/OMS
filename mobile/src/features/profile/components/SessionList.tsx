/** The signed-in user's sessions, newest first; the newest one is treated as this device. */
import React from 'react';
import { View } from 'react-native';
import { Monitor, Power, Smartphone } from 'lucide-react-native';
import { ListRow, PrimaryButton, Skeletons, T } from '../../../shared/components/ui';
import { toast } from '../../../shared/components/Toast';
import useAuthStore from '../../../shared/store/authStore';
import { useActiveSessions, useTerminateOtherSessions, useTerminateSession } from '../hooks/useProfile';

export const SessionList = () => {
  const userId = useAuthStore((s) => s.user?.id);
  const { data, isLoading, refetch } = useActiveSessions();
  const terminate = useTerminateSession();
  const terminateOthers = useTerminateOtherSessions();
  const sessions = (data || [])
    .filter((s: any) => s.employeeId === userId)
    .sort((a: any, b: any) => new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime());
  const currentId = sessions[0]?.id;

  const run = async (job: Promise<unknown>, ok: string, fail: string) => {
    try {
      await job;
      toast.success(ok);
      refetch();
    } catch {
      toast.error(fail);
    }
  };

  if (isLoading) return <Skeletons rows={[60]} />;
  if (!sessions.length) return <T muted>No active sessions found.</T>;
  return (
    <View>
      {sessions.map((s: any, i: number) => (
        <ListRow
          key={s.id}
          icon={s.deviceType === 'Mobile' ? Smartphone : Monitor}
          title={[s.os, s.browser].filter(Boolean).join(' · ') || s.deviceName || 'Unknown device'}
          caption={[s.ipAddress, s.location, s.lastActivity && `Last active ${new Date(s.lastActivity).toLocaleString('en-IN')}`].filter(Boolean).join(' · ')}
          status={s.id === currentId ? 'This device' : undefined}
          statusTone="green"
          last={i === sessions.length - 1}
          right={s.id !== currentId ? <PrimaryButton small kind="soft" title="End" onPress={() => run(terminate.mutateAsync(s.id), 'Session terminated.', 'Failed to terminate session.')} style={{ minHeight: 48 }} /> : undefined}
        />
      ))}
      {sessions.length > 1 && (
        <PrimaryButton kind="danger" icon={Power} title="Log out other devices" loading={terminateOthers.isPending} onPress={() => run(terminateOthers.mutateAsync(currentId), 'All other sessions terminated.', 'Failed to terminate other sessions.')} />
      )}
    </View>
  );
};
