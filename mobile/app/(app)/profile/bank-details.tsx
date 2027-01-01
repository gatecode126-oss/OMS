/** Salary account details. */
import React, { useState, useEffect } from 'react';
import { Card, FormField } from '../../../src/shared/components/ui';
import useAuthStore from '../../../src/shared/store/authStore';
import { toast } from '../../../src/shared/components/Toast';
import { InfoCard, InfoRow, EditScreen, useProfile, useUpdateProfile } from '../../../src/features/profile';
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;

export default function BankDetailsScreen() {

  const { data: profile, isLoading, refetch } = useProfile();
  const authUser = useAuthStore((s) => s.user);
  const updateProfileMutation = useUpdateProfile();

  const p = profile || authUser;

  const [isEditing, setIsEditing] = useState(false);
  const [bankName, setBankName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankIfscCode, setBankIfscCode] = useState('');
  const [bankUpiId, setBankUpiId] = useState('');

  useEffect(() => {
    if (p) {
      setBankName(p.bankName || '');
      setBankAccountNumber(p.bankAccountNumber || '');
      setBankIfscCode(p.bankIfscCode || '');
      setBankUpiId(p.bankUpiId || '');
    }
  }, [p, isEditing]);

  const maskAccount = (num?: string) => {
    if (!num) return '—';
    const cleanNum = num.trim();
    if (cleanNum.length < 4) return cleanNum;
    return '•••• •••• ' + cleanNum.slice(-4);
  };

  const handleCancel = () => {
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (!bankName.trim()) {
      toast.error('Bank Name is required.');
      return;
    }
    if (!bankAccountNumber.trim()) {
      toast.error('Account Number is required.');
      return;
    }
    if (bankAccountNumber.trim().length < 9 || bankAccountNumber.trim().length > 18) {
      toast.error('Account Number must be between 9 and 18 digits.');
      return;
    }
    if (!bankIfscCode.trim()) {
      toast.error('IFSC Code is required.');
      return;
    }
    if (!IFSC_REGEX.test(bankIfscCode.toUpperCase().trim())) {
      toast.error('Please enter a valid 11-digit IFSC code (e.g. SBIN0001234).');
      return;
    }

    try {
      await updateProfileMutation.mutateAsync({
        employeeId: p?.id ?? authUser?.id ?? '',
        data: {
          bankName: bankName.trim(),
          bankAccountNumber: bankAccountNumber.trim(),
          bankIfscCode: bankIfscCode.toUpperCase().trim(),
          bankUpiId: bankUpiId.trim(),
        },
      });
      toast.success('Bank details updated successfully!');
      setIsEditing(false);
      refetch();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update bank details.');
    }
  };

  return (
    <EditScreen
      title="Bank details"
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
          <FormField label="Bank name (required)" value={bankName} onChangeText={setBankName} />
          <FormField label="Account number (required)" value={bankAccountNumber} onChangeText={setBankAccountNumber} keyboardType="numeric" />
          <FormField label="IFSC code (required)" value={bankIfscCode} onChangeText={setBankIfscCode} autoCapitalize="characters" placeholder="e.g. SBIN0001234" />
          <FormField label="UPI ID" value={bankUpiId} onChangeText={setBankUpiId} autoCapitalize="none" placeholder="name@upi" />
        </Card>
      ) : (
        <InfoCard title="Salary account">
          <InfoRow label="Bank name" value={p?.bankName} />
          <InfoRow label="Account number" value={maskAccount(p?.bankAccountNumber)} />
          <InfoRow label="IFSC code" value={p?.bankIfscCode} />
          <InfoRow label="UPI ID" value={p?.bankUpiId} />
        </InfoCard>
      )}
    </EditScreen>
  );
}
