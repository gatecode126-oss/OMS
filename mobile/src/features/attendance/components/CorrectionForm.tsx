import React, { useState } from 'react';
import { View } from 'react-native';
import dayjs from 'dayjs';
import useTheme from '../../../shared/hooks/useTheme';
import { FormField, PrimaryButton, SegmentedTabs, T } from '../../../shared/components/ui';
import { toast } from '../../../shared/components/Toast';
import { parseTime } from '../punch/time';
import { errorText, useCorrections } from '../hooks/useCorrections';
import { AttendanceRecord, CorrectionRequest } from '../types';
import { correctionPayload, punchTypeOf } from './day';
import { Sheet } from './Sheet';

export type FormTarget = { date: string; record?: AttendanceRecord; request?: CorrectionRequest };
type PunchType = 'In' | 'Out';

const fields = (target: FormTarget, type: PunchType) => {
  const { record, request } = target;
  const value = request
    ? type === 'In' ? request.requestedPunchIn : request.requestedPunchOut
    : type === 'In' ? record?.punchIn : record?.punchOut;
  const t = parseTime(value);
  return { hour: t?.format('hh') ?? '', minute: t?.format('mm') ?? '', half: (t?.format('A') ?? 'AM') as 'AM' | 'PM' };
};

const Form: React.FC<{ target: FormTarget; save: ReturnType<typeof useCorrections>['save']; onClose: () => void }> = ({ target, save, onClose }) => {
  const { colors } = useTheme();
  const [type, setType] = useState<PunchType>(target.request ? punchTypeOf(target.request) : 'In');
  const [time, setTime] = useState(() => fields(target, type));
  const [reason, setReason] = useState(target.request?.reason ?? '');
  const [error, setError] = useState('');

  const changeType = (next: PunchType) => {
    setType(next);
    setTime(fields(target, next));
  };

  const submit = () => {
    const hh = parseInt(time.hour, 10);
    const mm = parseInt(time.minute, 10);
    if (isNaN(hh) || hh < 1 || hh > 12) return setError('Please enter a valid hour between 1 and 12.');
    if (isNaN(mm) || mm < 0 || mm > 59) return setError('Please enter a valid minute between 0 and 59.');
    if (!reason.trim()) return setError('Please provide a brief reason for the punch correction.');

    const hour = (hh % 12) + (time.half === 'PM' ? 12 : 0);
    const value = `${String(hour).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    const payload = correctionPayload({ ...target, type, time: value, reason: reason.trim() });
    const { requestedPunchIn: inAt, requestedPunchOut: outAt } = payload;
    if (inAt !== '--:--' && outAt !== '--:--' && outAt <= inAt) return setError('Punch out time must be after punch in time.');

    setError('');
    save.mutate(
      { id: target.request?.id, payload },
      {
        onSuccess: () => {
          toast.show(target.request ? 'Request resubmitted' : 'Request submitted', 'success');
          onClose();
        },
        onError: (e) => setError(errorText(e)),
      },
    );
  };

  return (
    <>
      <T muted>{dayjs(target.date).format('dddd, D MMMM YYYY')}</T>
      <SegmentedTabs options={[{ label: 'Punch in', value: 'In' }, { label: 'Punch out', value: 'Out' }]} value={type} onChange={changeType} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <FormField label="Hour" containerStyle={{ flex: 1 }} value={time.hour} onChangeText={(hour) => setTime({ ...time, hour })} keyboardType="number-pad" maxLength={2} placeholder="09" />
        <FormField label="Minute" containerStyle={{ flex: 1 }} value={time.minute} onChangeText={(minute) => setTime({ ...time, minute })} keyboardType="number-pad" maxLength={2} placeholder="30" />
      </View>
      <SegmentedTabs options={[{ label: 'AM', value: 'AM' }, { label: 'PM', value: 'PM' }]} value={time.half} onChange={(half) => setTime({ ...time, half })} />
      <FormField label="Reason" value={reason} onChangeText={setReason} multiline placeholder="Why does this punch need correcting?" />
      {error ? <T color={colors.danger} accessibilityLiveRegion="polite">{error}</T> : null}
      <PrimaryButton kind="blue" title={target.request ? 'Resubmit request' : 'Submit request'} onPress={submit} loading={save.isPending} />
    </>
  );
};

export const CorrectionForm: React.FC<{ target: FormTarget | null; save: ReturnType<typeof useCorrections>['save']; onClose: () => void }> = ({ target, save, onClose }) => (
  <Sheet visible={!!target} title={target?.request ? 'Edit correction' : 'Correct punch'} onClose={onClose}>
    {target ? <Form target={target} save={save} onClose={onClose} /> : null}
  </Sheet>
);
