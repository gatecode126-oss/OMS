/** More tab: profile, shortcuts and every menu item. Layout: design/More.dc.html */
import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import Constants from 'expo-constants';
import {
  Bell, Briefcase, Building2, Camera, ChartColumn, CircleHelp, CreditCard, FileText, IdCard, IndianRupee, Info, Lock,
  LogOut, LucideIcon, MapPin, Megaphone, MessageCircle, MonitorSmartphone, Phone, QrCode, Settings, Shield, Signal,
  Smile, User, Users,
} from 'lucide-react-native';
import { Card, Failed, HeroCard, ListRow, Press, PrimaryButton, ProgressBar, Rise, ScreenScaffold, Skeletons, StatTile, StatusPill, T, Tone } from '../../../src/shared/components/ui';
import { Avatar } from '../../../src/shared/components/Avatar';
import { Dialog } from '../../../src/shared/components/Overlay';
import { toast } from '../../../src/shared/components/Toast';
import useAuthStore from '../../../src/shared/store/authStore';
import usePresenceStore from '../../../src/shared/store/presenceStore';
import useUserPermissions from '../../../src/shared/hooks/useUserPermissions';
import useBranding from '../../../src/shared/hooks/useBranding';
import { palette } from '../../../src/shared/theme/tokens';
import ENV from '../../../src/config/env';
import { useProfile, useProfileCompleteness } from '../../../src/features/profile';
import { PhotoViewer, ProfileSheet, ProfileSheets } from '../../../src/features/profile/components/ProfileSheets';
import { useNotificationsUnreadCount } from '../../../src/features/notifications';
import { useConversations } from '../../../src/features/chat/hooks/useChat';
import { useMyPayroll } from '../../../src/features/payroll/hooks/usePayrollData';
import { statusLabel } from '../../../src/features/payroll/utils/lines';
import { useProjects } from '../../../src/features/projects/hooks/useProjectsData';
import { useVaultDocuments } from '../../../src/features/documents/api';

type Item = { title: string; icon: LucideIcon; go: () => void; caption?: string; status?: string; show?: boolean };

const SCORES = [
  ['attendance', 'Attendance'], ['taskCompletion', 'Task completion'],
  ['reportSubmission', 'Report submission'], ['leaveDiscipline', 'Leave discipline'],
];

const Menu = ({ title, items }: { title: string; items: Item[] }) => {
  const visible = items.filter((i) => i.show !== false);
  return (
    <Card title={title}>
      {visible.map((item, i) => (
        <ListRow key={item.title} title={item.title} caption={item.caption} icon={item.icon} status={item.status} statusTone="sky" onPress={item.go} last={i === visible.length - 1} />
      ))}
    </Card>
  );
};

export default function MoreScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const { hasPermission } = useUserPermissions();
  const { branding } = useBranding();
  const presence = usePresenceStore();

  const [sheet, setSheet] = useState<ProfileSheet>(null);
  const [viewPhoto, setViewPhoto] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const { data: profile, isLoading, isError, refetch } = useProfile();
  const completeness = useProfileCompleteness(profile);
  const canPayroll = hasPermission('payroll_management', 'read');
  const canDocs = hasPermission('document_management', 'read');
  const { data: unread } = useNotificationsUnreadCount();
  const { data: conversations } = useConversations();
  const { data: payroll } = useMyPayroll();
  const { data: docs } = useVaultDocuments(canDocs);
  const { data: projects } = useProjects();

  const chatUnread = conversations?.reduce((n: number, c: any) => n + (c.unreadCount || 0), 0) || 0;
  const slip = payroll?.payments[0];
  const activeProjects = projects?.filter((p: any) => !/complete|cancel/i.test(p.status || '')).length;

  const name = profile?.name || user?.name || '';
  const avatar = profile?.avatarUrl || profile?.avatar || profile?.profilePhoto || profile?.photoUrl || profile?.image || profile?.profileImage || user?.avatarUrl || (user as any)?.avatar;
  const subtitle = [profile?.designation || user?.designation || user?.role, profile?.department || user?.department].filter(Boolean).join(' · ');
  // Stored scores only; the schema defaults them to 0, which means "not scored".
  const scores = SCORES.map(([key, label]) => ({ label, value: Number(profile?.performanceScore?.[key]) })).filter((s) => s.value > 0);
  const overall = Number(profile?.performanceScore?.overall);

  const go = (path: string) => () => router.push(path as any);
  const webOnly = (title: string) => () => toast.info(`${title} is available on the web portal.`);

  const handleLogout = async () => {
    setConfirmLogout(false);
    try {
      queryClient.clear();
      await logout();
      router.replace('/(auth)/login' as any);
    } catch {
      toast.error('Logout failed. Please try again.');
    }
  };

  const tiles = [
    { show: canPayroll, title: 'Salary', icon: IndianRupee, tone: 'yellow' as Tone, value: slip ? statusLabel(slip.status) || '–' : '–', caption: slip ? `${slip.month} ${slip.year}` : undefined, path: '/(app)/payroll' },
    { show: true, title: 'Documents', icon: FileText, tone: 'sky' as Tone, value: docs?.length ?? '–', caption: 'files', path: '/(app)/profile/documents' },
    { show: true, title: 'Projects', icon: Briefcase, tone: 'green' as Tone, value: activeProjects ?? '–', caption: 'active', path: '/(app)/(tabs)/work?tab=projects' },
    { show: true, title: 'Alerts', icon: Bell, tone: 'plain' as Tone, value: unread ?? '–', caption: 'unread', path: '/(app)/notifications' },
  ].filter((t) => t.show);

  return (
    <ScreenScaffold title="More" onRefresh={() => queryClient.invalidateQueries()}>
      <Rise>
        <HeroCard
          kind="dark"
          badge={
            <Press onPress={() => setViewPhoto(true)} accessibilityLabel="View profile photo">
              <Avatar key={avatar} source={avatar} name={name} size={72} />
            </Press>
          }
        >
          <T v="section" size={22} color={palette.white}>{name}</T>
          <T color={palette.white}>{subtitle}</T>
          {presence.customStatus ? <T color={palette.onDarkMuted}>{presence.customStatus.emoji} {presence.customStatus.text}</T> : null}
          <PrimaryButton small kind="yellow" icon={Camera} title="Change photo" loading={uploading} onPress={() => setSheet('photo')} style={{ alignSelf: 'flex-start', marginTop: 8, minHeight: 48 }} />
        </HeroCard>
      </Rise>

      <Rise index={1} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {tiles.map((t) => (
          <StatTile key={t.title} icon={t.icon} tone={t.tone} label={t.title} value={t.value} caption={t.caption} onPress={go(t.path)} style={{ flexBasis: '45%', flexGrow: 1 }} />
        ))}
      </Rise>

      {isLoading ? <Skeletons rows={[160]} /> : isError && !profile ? <Failed onRetry={refetch} /> : (
        <>
          {scores.length > 0 && (
            <Card title={overall > 0 ? `Performance · ${overall}% overall` : 'Performance'} style={{ gap: 10 }}>
              {scores.map((s) => (
                <View key={s.label} style={{ gap: 4 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <T muted>{s.label}</T>
                    <T v="row" tabular>{s.value}%</T>
                  </View>
                  <ProgressBar value={s.value} />
                </View>
              ))}
            </Card>
          )}
          <Card title="Employee">
            {([
              ['Employee ID', profile?.employeeCode || profile?.id || user?.employeeId || user?.id],
              ['Email', profile?.email || user?.email],
              ['Phone', profile?.phone || user?.phone],
              ['Branch', profile?.branch || user?.branch],
            ] as const).map(([label, value]) => (
              <View key={label} style={{ paddingVertical: 6 }}>
                <T v="caption" muted>{label}</T>
                <T v="row" selectable>{value || '—'}</T>
              </View>
            ))}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 8 }}>
              <T muted style={{ flex: 1 }}>Profile completeness</T>
              <StatusPill label={`${completeness.percentage}%`} />
            </View>
            <ProgressBar value={completeness.percentage} />
          </Card>
        </>
      )}

      <Menu title="Menu" items={[
        { title: 'Chat', icon: MessageCircle, go: go('/(app)/(tabs)/inbox'), status: chatUnread ? String(chatUnread) : undefined, show: hasPermission('notifications', 'read') },
        { title: 'QR pass', icon: QrCode, go: go('/(app)/attendance-qr') },
        { title: 'Employees', icon: Users, go: webOnly('Employees'), show: hasPermission('employee_management', 'read') },
        { title: 'Reports and analytics', icon: ChartColumn, go: webOnly('Reports and analytics'), show: hasPermission('security_audit_logs', 'read') },
        { title: 'Announcements', icon: Megaphone, go: webOnly('Announcements'), show: hasPermission('announcements', 'read') },
        { title: 'Settings', icon: Settings, go: go('/(app)/profile/security'), caption: 'Theme, password, sessions' },
        { title: 'Help and support', icon: CircleHelp, go: go('/(app)/profile/help') },
        { title: 'About', icon: Info, go: go('/(app)/profile/about') },
      ]} />

      <Menu title="My profile" items={[
        { title: 'Basic information', icon: User, go: go('/(app)/profile/personal') },
        { title: 'Contact information', icon: Phone, go: go('/(app)/profile/contact') },
        { title: 'Professional information', icon: Building2, go: go('/(app)/profile/professional') },
        { title: 'Address', icon: MapPin, go: go('/(app)/profile/address') },
        { title: 'Emergency contact', icon: Phone, go: go('/(app)/profile/emergency') },
        { title: 'Bank details', icon: CreditCard, go: go('/(app)/profile/bank-details') },
        { title: 'Identity information', icon: IdCard, go: go('/(app)/profile/documents'), caption: 'Aadhaar, PAN and uploads' },
      ]} />

      <Menu title="Account and status" items={[
        { title: 'Change password', icon: Lock, go: go('/(app)/profile/security?action=password') },
        { title: 'Security and login', icon: Shield, go: go('/(app)/profile/security') },
        { title: 'Update status', icon: Smile, go: () => setSheet('status'), caption: presence.customStatus ? `${presence.customStatus.emoji} ${presence.customStatus.text}` : 'Set custom status' },
        { title: 'Connection health', icon: Signal, go: () => setSheet('connection'), caption: `${presence.connectionState}${presence.ping ? ` · ${presence.ping} ms` : ''}` },
        { title: 'Active sessions and devices', icon: MonitorSmartphone, go: () => setSheet('sessions') },
      ]} />

      <PrimaryButton kind="danger" icon={LogOut} title="Log out" onPress={() => setConfirmLogout(true)} />

      <T v="caption" muted center>
        {[branding?.companyName, `v${Constants.expoConfig?.version ?? '–'}`, ENV.ENV !== 'production' && ENV.ENV, 'Powered by Gatecode'].filter(Boolean).join(' · ')}
      </T>

      <ProfileSheets sheet={sheet} onClose={() => setSheet(null)} employeeId={profile?.id || user?.id} onBusy={setUploading} />
      <PhotoViewer uri={avatar} visible={viewPhoto} onClose={() => setViewPhoto(false)} onChange={() => { setViewPhoto(false); setSheet('photo'); }} />
      <Dialog
        visible={confirmLogout}
        title="Log out?"
        message="You will need an active connection to sign back in."
        confirmLabel="Log out"
        intent="danger"
        onConfirm={handleLogout}
        onCancel={() => setConfirmLogout(false)}
      />
    </ScreenScaffold>
  );
}
