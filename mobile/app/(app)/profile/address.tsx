/** Current and permanent address. */
import React, { useState, useEffect } from 'react';
import { Switch } from 'react-native';
import { Card, FormField, T } from '../../../src/shared/components/ui';
import useAuthStore from '../../../src/shared/store/authStore';
import { Address } from '../../../src/features/profile/types';
import { toast } from '../../../src/shared/components/Toast';
import { InfoCard, InfoRow, EditScreen, useProfile, useUpdateProfile } from '../../../src/features/profile';
export default function AddressScreen() {

  const { data: profile, isLoading, refetch } = useProfile();
  const authUser = useAuthStore((s) => s.user);
  const updateProfileMutation = useUpdateProfile();

  const p = profile || authUser;

  const [isEditing, setIsEditing] = useState(false);

  // Current Address states
  const [currLine1, setCurrLine1] = useState('');
  const [currCity, setCurrCity] = useState('');
  const [currState, setCurrState] = useState('');
  const [currCountry, setCurrCountry] = useState('India');
  const [currPin, setCurrPin] = useState('');

  // Permanent Address states
  const [permLine1, setPermLine1] = useState('');
  const [permCity, setPermCity] = useState('');
  const [permState, setPermState] = useState('');
  const [permCountry, setPermCountry] = useState('India');
  const [permPin, setPermPin] = useState('');

  // Same Address Toggle
  const [isSameAddress, setIsSameAddress] = useState(false);

  useEffect(() => {
    if (p) {
      const curr = p.currentAddress || {};
      const perm = p.permanentAddress || {};

      setCurrLine1(curr.line1 || '');
      setCurrCity(curr.city || '');
      setCurrState(curr.state || '');
      setCurrCountry(curr.country || 'India');
      setCurrPin(curr.postalCode || curr.pinCode || curr.pincode || '');

      setPermLine1(perm.line1 || '');
      setPermCity(perm.city || '');
      setPermState(perm.state || '');
      setPermCountry(perm.country || 'India');
      setPermPin(perm.postalCode || perm.pinCode || perm.pincode || '');

      // Check if both addresses are exactly same
      const same =
        curr.line1 === perm.line1 &&
        curr.city === perm.city &&
        curr.state === perm.state &&
        curr.country === perm.country &&
        (curr.postalCode || curr.pinCode || curr.pincode) === (perm.postalCode || perm.pinCode || perm.pincode);
      setIsSameAddress(!!same && !!curr.line1);
    }
  }, [p, isEditing]);

  // Sync current address to permanent address if toggle is active
  useEffect(() => {
    if (isSameAddress) {
      setPermLine1(currLine1);
      setPermCity(currCity);
      setPermState(currState);
      setPermCountry(currCountry);
      setPermPin(currPin);
    }
  }, [isSameAddress, currLine1, currCity, currState, currCountry, currPin]);

  const handleCancel = () => {
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (!currLine1.trim() || !currCity.trim() || !currState.trim() || !currPin.trim()) {
      toast.error('Please fill all required current address fields.');
      return;
    }

    if (!isSameAddress && (!permLine1.trim() || !permCity.trim() || !permState.trim() || !permPin.trim())) {
      toast.error('Please fill all permanent address fields or enable "Same as Current Address".');
      return;
    }

    const currentAddressObj: Address = {
      line1: currLine1.trim(),
      city: currCity.trim(),
      state: currState.trim(),
      country: currCountry.trim(),
      postalCode: currPin.trim(),
    };

    const permanentAddressObj: Address = isSameAddress
      ? currentAddressObj
      : {
          line1: permLine1.trim(),
          city: permCity.trim(),
          state: permState.trim(),
          country: permCountry.trim(),
          postalCode: permPin.trim(),
        };

    try {
      await updateProfileMutation.mutateAsync({
        employeeId: p?.id ?? authUser?.id ?? '',
        data: {
          currentAddress: currentAddressObj,
          permanentAddress: permanentAddressObj,
        },
      });
      toast.success('Address details updated successfully!');
      setIsEditing(false);
      refetch();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update address.');
    }
  };

  return (
    <EditScreen
      title="Address"
      editing={isEditing}
      loading={isLoading}
      canEdit={!!profile}
      saving={updateProfileMutation.isPending}
      onEdit={() => setIsEditing(true)}
      onCancel={handleCancel}
      onSave={handleSave}
      onRetry={refetch}
    >
      {isEditing ? (
        <>
        <Card title="Current address" style={{ gap: 10 }}>
          <FormField label="Address line 1" value={currLine1} onChangeText={setCurrLine1} placeholder="Street, house or apartment number" />
          <FormField label="City" value={currCity} onChangeText={setCurrCity} />
          <FormField label="State" value={currState} onChangeText={setCurrState} />
          <FormField label="Country" value={currCountry} onChangeText={setCurrCountry} />
          <FormField label="Postal code / PIN" value={currPin} onChangeText={setCurrPin} keyboardType="numeric" />
        </Card>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <T v="row" style={{ flex: 1 }}>Permanent address same as current</T>
          <Switch accessibilityLabel="Permanent address same as current" value={isSameAddress} onValueChange={setIsSameAddress} />
        </Card>
        {!isSameAddress && (
        <Card title="Permanent address" style={{ gap: 10 }}>
          <FormField label="Address line 1" value={permLine1} onChangeText={setPermLine1} placeholder="Street, house or apartment number" />
          <FormField label="City" value={permCity} onChangeText={setPermCity} />
          <FormField label="State" value={permState} onChangeText={setPermState} />
          <FormField label="Country" value={permCountry} onChangeText={setPermCountry} />
          <FormField label="Postal code / PIN" value={permPin} onChangeText={setPermPin} keyboardType="numeric" />
        </Card>
        )}
        </>
      ) : (
        <>
          <InfoCard title="Current address">
            <InfoRow label="Address line 1" value={p?.currentAddress?.line1} />
            <InfoRow label="City" value={p?.currentAddress?.city} />
            <InfoRow label="State" value={p?.currentAddress?.state} />
            <InfoRow label="Country" value={p?.currentAddress?.country} />
            <InfoRow label="Postal code" value={p?.currentAddress?.postalCode || p?.currentAddress?.pinCode} />
          </InfoCard>
          <InfoCard title="Permanent address">
            <InfoRow label="Address line 1" value={p?.permanentAddress?.line1} />
            <InfoRow label="City" value={p?.permanentAddress?.city} />
            <InfoRow label="State" value={p?.permanentAddress?.state} />
            <InfoRow label="Country" value={p?.permanentAddress?.country} />
            <InfoRow label="Postal code" value={p?.permanentAddress?.postalCode || p?.permanentAddress?.pinCode} />
          </InfoCard>
        </>
      )}
    </EditScreen>
  );
}
