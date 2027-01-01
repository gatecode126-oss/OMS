/** Theme, password and sessions. */
import React, { useState, useEffect } from 'react';
import { ScrollView } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { KeyRound } from 'lucide-react-native';
import { FormField, PrimaryButton, ScreenScaffold, T } from '../../../src/shared/components/ui';
import { Modal } from '../../../src/shared/components/Overlay';
import { useThemeStore, ThemeMode } from '../../../src/shared/store/themeStore';
import useAuthStore from '../../../src/shared/store/authStore';
import { toast } from '../../../src/shared/components/Toast';
import apiClient from '../../../src/shared/services/apiClient';
import { useProfile, useUpdateProfile, InfoCard, Chips, SessionList } from '../../../src/features/profile';

const THEMES = [
  { label: 'Follow system', value: 'system' },
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
];

export default function SecurityScreen() {
  const params = useLocalSearchParams();
  const queryClient = useQueryClient();
  const { user, logout } = useAuthStore();
  const themeMode = useThemeStore((state) => state.themeMode);
  const setThemeMode = useThemeStore((state) => state.setThemeMode);

  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordChanging, setPasswordChanging] = useState(false);

  const { data: profile } = useProfile();
  const updateProfileMutation = useUpdateProfile();

  useEffect(() => {
    if (params.action === 'password') setPasswordModalVisible(true);
  }, [params.action]);

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error('All password fields are required.');
      return;
    }
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirm password do not match.');
      return;
    }
    if (currentPassword === newPassword) {
      toast.error('New password cannot be the same as your current password.');
      return;
    }

    setPasswordChanging(true);
    try {
      // 1. Silently verify current password by attempting mock login
      const companyCode = user?.companyCode || profile?.companyCode || 'GATECODE';
      try {
        await apiClient.post('/api/v1/auth/login', {
          email: user?.email,
          password: currentPassword,
          companyCode,
        });
      } catch (loginErr: any) {
        toast.error('Current password is incorrect.');
        setPasswordChanging(false);
        return;
      }

      // 2. Password is correct, call PUT /employees/:id to update it
      const targetUserId = profile?.id || user?.id;
      if (!targetUserId) {
        toast.error('User ID not found.');
        setPasswordChanging(false);
        return;
      }

      await updateProfileMutation.mutateAsync({
        employeeId: targetUserId,
        data: {
          password: newPassword,
        },
      });

      toast.success('Password updated successfully! Please login again with your new password.');
      setPasswordModalVisible(false);
      
      // Auto-logout for security reasons after password change
      setTimeout(async () => {
        queryClient.clear();
        await logout();
      }, 1500);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update password.');
    } finally {
      setPasswordChanging(false);
    }
  };

  return (
    <ScreenScaffold title="Settings" subtitle="Security and preferences">
      <InfoCard title="Appearance">
        <Chips options={THEMES} value={themeMode} onChange={(v) => setThemeMode(v as ThemeMode)} />
      </InfoCard>
      <InfoCard title="Password">
        <T muted style={{ marginBottom: 12 }}>Change your password regularly to keep your account secure.</T>
        <PrimaryButton kind="blue" icon={KeyRound} title="Change password" onPress={() => setPasswordModalVisible(true)} />
      </InfoCard>
      <InfoCard title="Active login sessions">
        <SessionList />
      </InfoCard>

      <Modal visible={passwordModalVisible} onClose={() => setPasswordModalVisible(false)} title="Change password">
        <ScrollView contentContainerStyle={{ gap: 10 }} keyboardShouldPersistTaps="handled">
          <FormField label="Current password" value={currentPassword} onChangeText={setCurrentPassword} secureTextEntry />
          <FormField label="New password" value={newPassword} onChangeText={setNewPassword} secureTextEntry />
          <FormField label="Confirm new password" value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry />
          <PrimaryButton kind="blue" title="Save" onPress={handleChangePassword} loading={passwordChanging} />
        </ScrollView>
      </Modal>
    </ScreenScaffold>
  );
}
