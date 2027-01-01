import { useRef, useState } from 'react';
import { requireOptionalNativeModule } from 'expo';
import { useQueryClient } from '@tanstack/react-query';
import attendanceApi from '../api/attendanceApi';
import useOfflineStore from '../../../shared/store/offlineStore';
import { toast } from '../../../shared/components/Toast';
import { punchKind, PunchPhase, PunchRecord, runPunch } from './runPunch';

const authenticate = async (): Promise<'ok' | 'cancelled' | 'unavailable'> => {
  // Loaded on use: an older dev build without this native module can still open the app.
  // Throwing here stops the punch before any request is sent.
  if (!requireOptionalNativeModule('ExpoLocalAuthentication')) throw new Error('Punch needs the newer app build.');
  const LocalAuthentication: typeof import('expo-local-authentication') = require('expo-local-authentication');
  if ((await LocalAuthentication.getEnrolledLevelAsync()) === LocalAuthentication.SecurityLevel.NONE) return 'unavailable';
  const result = await LocalAuthentication.authenticateAsync({ promptMessage: 'Confirm it is you', cancelLabel: 'Cancel', disableDeviceFallback: false });
  return result.success ? 'ok' : 'cancelled';
};

const MESSAGES: Record<string, string> = {
  offline: 'You are offline. Connect to punch.',
  unavailable: 'Set a screen lock on this phone to punch.',
  changed: 'Attendance changed. Check the times and hold again.',
  error: 'Punch failed. Check the times, then try again.',
};

export function usePunch(record: PunchRecord | null | undefined) {
  const queryClient = useQueryClient();
  const online = useOfflineStore((s) => s.isConnected);
  const [phase, setPhase] = useState<PunchPhase>('idle');
  const [message, setMessage] = useState<string>();
  const busy = useRef(false);

  const onHoldChange = (holding: boolean) => {
    if (holding) setMessage(undefined);
    setPhase(holding ? 'holding' : 'idle');
  };

  const punch = async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const result = await runPunch(
        {
          isOnline: () => useOfflineStore.getState().isConnected,
          authenticate,
          fetchToday: () => attendanceApi.fetchTodayStatus(),
          // Same request bodies the app has always sent.
          punchIn: () => attendanceApi.clockIn({ location: { latitude: 28.6139, longitude: 77.209 } }),
          punchOut: (id) => attendanceApi.clockOut(id, { notes: 'Shift completed.' }),
          onPhase: setPhase,
        },
        punchKind(record),
      );
      await queryClient.invalidateQueries({ queryKey: ['attendance'] });
      if (result.ok) {
        toast.success(`Punched ${result.kind} at ${result.time}`);
        setTimeout(() => setPhase('idle'), 2200);
      } else {
        setMessage(result.message || MESSAGES[result.reason]);
      }
    } catch (error: any) {
      setPhase('failed');
      setMessage(error?.message || MESSAGES.error);
    } finally {
      busy.current = false;
    }
  };

  return {
    phase: !online && phase === 'idle' ? ('offline' as const) : phase,
    message: !online ? MESSAGES.offline : message,
    kind: punchKind(record),
    punch,
    onHoldChange,
  };
}
