/** Sheets opened from More: photo, status, connection test, sessions. */
import React, { useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Images, Trash2, X } from 'lucide-react-native';
import { FormField, PrimaryButton, RoundButton, T } from '../../../shared/components/ui';
import { BottomSheet } from '../../../shared/components/Overlay';
import { toast } from '../../../shared/components/Toast';
import useTheme from '../../../shared/hooks/useTheme';
import usePresenceStore from '../../../shared/store/presenceStore';
import { palette } from '../../../shared/theme/tokens';
import chatApi from '../../chat/api/chatApi';
import { useUpdateStatus } from '../../chat/hooks/useChat';
import { useUpdateProfilePhoto } from '../hooks/useProfile';
import { Chips } from './Chips';
import { SessionList } from './SessionList';

export type ProfileSheet = 'photo' | 'status' | 'connection' | 'sessions' | null;

const EMOJI = ['💬', '💻', '🌴', '🚗', '🤒', '🗓️', '✈️', '🏃'].map((v) => ({ value: v, label: v }));
const EXPIRY = [['30', '30 min'], ['60', '1 hour'], ['240', '4 hours'], ['1440', 'Today'], ['never', 'Never']].map(([value, label]) => ({ value, label }));

export const ProfileSheets = ({ sheet, onClose, employeeId, onBusy }: {
  sheet: ProfileSheet;
  onClose: () => void;
  employeeId?: string;
  onBusy: (busy: boolean) => void;
}) => {
  const presence = usePresenceStore();
  const updateStatus = useUpdateStatus();
  const { mutateAsync: updatePhoto } = useUpdateProfilePhoto();
  const [text, setText] = useState('');
  const [emoji, setEmoji] = useState('💬');
  const [expiry, setExpiry] = useState('60');
  const [testing, setTesting] = useState(false);
  const [ping, setPing] = useState<number | null>(null);

  const upload = async (base64Image: string) => {
    if (!employeeId) return toast.error('User ID not found');
    onClose();
    onBusy(true);
    try {
      await updatePhoto({ employeeId, base64Image });
      toast.success('Profile picture updated.');
    } catch (err: any) {
      toast.error(err?.message || 'Could not save the profile photo.');
    } finally {
      onBusy(false);
    }
  };

  const fromPicker = async (camera: boolean) => {
    const permission = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return toast.error(camera ? 'Camera access permission is required.' : 'Media library access permission is required.');
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7, base64: true };
    const result = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    const base64 = !result.canceled && result.assets?.[0]?.base64;
    if (base64) await upload(`data:image/jpeg;base64,${base64}`);
  };

  const saveStatus = async () => {
    const minutes = expiry === 'never' ? null : Number(expiry);
    try {
      await updateStatus.mutateAsync({ status: 'available', emoji, expiresInMinutes: minutes });
      presence.setCustomStatus({ emoji, text, expiresAt: minutes ? new Date(Date.now() + minutes * 60000).toISOString() : null });
      toast.success('Status updated.');
      onClose();
    } catch {
      toast.error('Failed to update status');
    }
  };

  const testPing = async () => {
    setTesting(true);
    setPing(null);
    try {
      let total = 0;
      for (let i = 0; i < 3; i++) {
        const start = Date.now();
        await chatApi.pingServer();
        total += Date.now() - start;
        await new Promise((r) => setTimeout(r, 200));
      }
      const avg = Math.round(total / 3);
      setPing(avg);
      presence.setConnectionInfo({ ping: avg });
    } catch {
      toast.error('Latency test failed');
    } finally {
      setTesting(false);
    }
  };

  const line = (label: string, value: string) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingVertical: 8 }}>
      <T muted>{label}</T>
      <T v="row" tabular>{value}</T>
    </View>
  );

  return (
    <>
      <BottomSheet visible={sheet === 'photo'} onClose={onClose} title="Change profile photo">
        <View style={{ gap: 10 }}>
          <PrimaryButton icon={Images} title="Choose from gallery" onPress={() => fromPicker(false)} />
          <PrimaryButton kind="soft" icon={Camera} title="Take photo" onPress={() => fromPicker(true)} />
          <PrimaryButton kind="soft" icon={Trash2} title="Remove current photo" onPress={() => upload('')} />
        </View>
      </BottomSheet>

      <BottomSheet visible={sheet === 'status'} onClose={onClose} title="Set status">
        <View style={{ gap: 10 }}>
          <Chips label="Icon" options={EMOJI} value={emoji} onChange={setEmoji} />
          <FormField label="Status message" placeholder="What's your status?" value={text} onChangeText={setText} />
          <Chips label="Clear after" options={EXPIRY} value={expiry} onChange={setExpiry} />
          <PrimaryButton kind="blue" title="Save status" onPress={saveStatus} loading={updateStatus.isPending} />
        </View>
      </BottomSheet>

      <BottomSheet visible={sheet === 'connection'} onClose={onClose} title="Connection health">
        {line('State', presence.connectionState)}
        {line('Latency', presence.ping ? `${presence.ping} ms` : '—')}
        {line('Network', String(presence.networkType).toUpperCase())}
        {ping !== null ? <T muted center>Measured {ping} ms: {ping < 100 ? 'excellent' : ping < 300 ? 'stable' : 'high latency'}</T> : null}
        <PrimaryButton kind="blue" title={testing ? 'Testing' : 'Run ping test'} loading={testing} onPress={testPing} />
      </BottomSheet>

      <BottomSheet visible={sheet === 'sessions'} onClose={onClose} title="Active sessions">
        <ScrollView style={{ maxHeight: 440 }}>
          <SessionList />
        </ScrollView>
      </BottomSheet>
    </>
  );
};

export const PhotoViewer = ({ uri, visible, onClose, onChange }: { uri?: string; visible: boolean; onClose: () => void; onChange: () => void }) => {
  const { colors } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: palette.ink, alignItems: 'center', justifyContent: 'center', gap: 20, padding: 20 }}>
        <RoundButton label="Close" onPress={onClose}><X size={22} color={colors.text} /></RoundButton>
        {uri ? <Image source={{ uri }} style={{ width: '100%', aspectRatio: 1, borderRadius: 24 }} contentFit="contain" /> : <T color={palette.white}>No profile photo</T>}
        <PrimaryButton kind="yellow" icon={Camera} title="Change photo" onPress={onChange} />
      </View>
    </Modal>
  );
};
