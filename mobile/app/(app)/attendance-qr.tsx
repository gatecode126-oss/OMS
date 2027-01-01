import React from 'react';
import { Image, Share, View } from 'react-native';
import { QrCode, RefreshCw, Share2 } from 'lucide-react-native';
import { useAuthStore } from '../../src/shared/store/authStore';
import { useProfile } from '../../src/features/profile/hooks/useProfile';
import { Avatar } from '../../src/shared/components';
import { Card, Empty, PrimaryButton, Query, Rise, ScreenScaffold, T } from '../../src/shared/components/ui';
import { palette } from '../../src/shared/theme/tokens';

export default function AttendanceQRScreen() {
  const user = useAuthStore((s) => s.user) as any;
  const { data: profile, isLoading, error, refetch } = useProfile();
  const p = profile as any;

  const name: string = p?.name || user?.name || '';
  const designation: string | undefined = p?.designation || user?.designation;
  const company: string | undefined = p?.companyName || user?.companyName;
  const employeeId: string | undefined = p?.employeeCode || p?.id || user?.id;
  const branch: string | undefined = p?.branch || p?.officeLocation;
  const department: string | undefined = p?.department || user?.department;
  const avatar = p?.avatarUrl || p?.avatar || p?.profilePhoto || p?.photoUrl || p?.image || p?.profileImage || user?.avatarUrl || user?.avatar;
  const facts = [['Employee ID', employeeId], ['Department', department], ['Office branch', branch]].filter(([, v]) => !!v);

  const share = () => {
    const lines = [['Name', name], ['Emp ID', employeeId], ['Designation', designation], ['Company', company], ['Branch', branch]];
    Share.share({ message: ['Digital attendance pass', ...lines.filter(([, v]) => !!v).map(([k, v]) => `${k}: ${v}`)].join('\n') }).catch(() => {});
  };

  return (
    <ScreenScaffold title="Attendance pass" onRefresh={refetch}>
      <Query loading={isLoading} error={error} hasData={!!profile} onRetry={refetch} skeleton={[180, 260]}>
        <Rise>
          <Card style={{ alignItems: 'center', gap: 6 }}>
            {company ? <T v="caption" muted center>{company}</T> : null}
            <Avatar name={name} size={76} source={avatar || undefined} />
            <T v="section" center>{name}</T>
            {designation ? <T muted center>{designation}</T> : null}
            {facts.map(([label, value]) => (
              <View key={label} style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch' }}>
                <T muted>{label}</T>
                <T v="row" style={{ flex: 1, textAlign: 'right' }}>{value}</T>
              </View>
            ))}
          </Card>
        </Rise>
        <Rise index={1}>
          {p?.qrCodeUrl ? (
            <Card style={{ alignItems: 'center', gap: 10 }}>
              {/* White plate so the code scans in dark mode too. */}
              <View style={{ backgroundColor: palette.white, padding: 12, borderRadius: 16 }}>
                <Image source={{ uri: p.qrCodeUrl }} style={{ width: 210, height: 210 }} resizeMode="contain" accessibilityLabel="Attendance QR code" />
              </View>
              <T muted center>Hold this 10 to 15 cm from the office kiosk camera.</T>
            </Card>
          ) : (
            <Empty icon={QrCode} title="No QR code yet" detail="Your profile has no attendance QR code." />
          )}
        </Rise>
        <PrimaryButton title="Share pass details" icon={Share2} onPress={share} />
        <PrimaryButton kind="soft" title="Refresh" icon={RefreshCw} onPress={() => refetch()} />
      </Query>
    </ScreenScaffold>
  );
}
