/** Phone and email details. */
import React, { useState, useEffect } from 'react';
import { Card, FormField } from '../../../src/shared/components/ui';
import useAuthStore from '../../../src/shared/store/authStore';
import { toast } from '../../../src/shared/components/Toast';
import { InfoCard, InfoRow, EditScreen, useProfile, useUpdateProfile } from '../../../src/features/profile';
export default function ContactInformationScreen() {

  const { data: profile, isLoading, refetch } = useProfile();
  const authUser = useAuthStore((s) => s.user);
  const updateProfileMutation = useUpdateProfile();

  const p = profile || authUser;

  const [isEditing, setIsEditing] = useState(false);
  const [phone, setPhone] = useState('');
  const [personalEmail, setPersonalEmail] = useState('');
  const [alternatePhone, setAlternatePhone] = useState('');
  const [officePhone, setOfficePhone] = useState('');

  useEffect(() => {
    if (p) {
      setPhone(p.phone || '');
      setPersonalEmail(p.personalEmail || '');
      setAlternatePhone(p.alternatePhone || '');
      setOfficePhone(p.officePhone || '');
    }
  }, [p, isEditing]);

  const handleCancel = () => {
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (!phone.trim()) {
      toast.error('Primary Mobile number is required.');
      return;
    }

    // Basic email format check
    if (personalEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(personalEmail)) {
      toast.error('Please enter a valid personal email address.');
      return;
    }

    try {
      await updateProfileMutation.mutateAsync({
        employeeId: p?.id ?? authUser?.id ?? '',
        data: {
          phone: phone.trim(),
          personalEmail: personalEmail.trim(),
          alternatePhone: alternatePhone.trim(),
          officePhone: officePhone.trim(),
        },
      });
      toast.success('Contact information updated successfully!');
      setIsEditing(false);
      refetch();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update contact information.');
    }
  };

  return (
    <EditScreen
      title="Contact info"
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
        <Card style={{ gap: 10 }}>
          <FormField label="Primary mobile (required)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <FormField label="Alternate mobile" value={alternatePhone} onChangeText={setAlternatePhone} keyboardType="phone-pad" />
          <FormField label="Personal email" value={personalEmail} onChangeText={setPersonalEmail} keyboardType="email-address" autoCapitalize="none" />
          <FormField label="Office phone" value={officePhone} onChangeText={setOfficePhone} keyboardType="phone-pad" />
        </Card>
      ) : (
        <>
          <InfoCard title="Official contact">
            <InfoRow label="Official email" value={p?.email} />
            <InfoRow label="Primary mobile" value={p?.phone} />
            <InfoRow label="Office phone" value={p?.officePhone} />
          </InfoCard>
          <InfoCard title="Personal contact">
            <InfoRow label="Personal email" value={p?.personalEmail} />
            <InfoRow label="Alternate mobile" value={p?.alternatePhone} />
          </InfoCard>
        </>
      )}
    </EditScreen>
  );
}
