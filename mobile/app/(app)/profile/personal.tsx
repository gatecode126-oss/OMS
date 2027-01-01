/** Basic information: view and edit. */
import React, { useState, useEffect } from 'react';
import { Card, FormField } from '../../../src/shared/components/ui';
import useAuthStore from '../../../src/shared/store/authStore';
import { toast } from '../../../src/shared/components/Toast';
import { InfoCard, InfoRow, EditScreen, Chips, useProfile, useUpdateProfile } from '../../../src/features/profile';
export default function PersonalInformationScreen() {

  const { data: profile, isLoading, refetch } = useProfile();
  const authUser = useAuthStore((s) => s.user);
  const updateProfileMutation = useUpdateProfile();

  const p = profile || authUser;

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [gender, setGender] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [maritalStatus, setMaritalStatus] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [nationality, setNationality] = useState('');
  const [religion, setReligion] = useState('');


  useEffect(() => {
    if (p) {
      setName(p.name || '');
      setGender(p.gender || '');
      setDateOfBirth(p.dateOfBirth || p.dob || '');
      setMaritalStatus(p.maritalStatus || '');
      setBloodGroup(p.bloodGroup || '');
      setNationality(p.nationality || '');
      setReligion(p.religion || '');
    }
  }, [p, isEditing]);

  const formatDate = (d?: string) => {
    if (!d) return '—';
    try {
      return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
    } catch {
      return d;
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error('Full Name is required.');
      return;
    }
    if (!p?.id) {
      toast.error('Employee ID not found.');
      return;
    }

    try {
      await updateProfileMutation.mutateAsync({
        employeeId: p.id,
        data: {
          name: name.trim(),
          gender,
          dateOfBirth: dateOfBirth.trim(),
          maritalStatus,
          bloodGroup,
          nationality: nationality.trim(),
          religion: religion.trim(),
        },
      });
      toast.success('Basic details updated successfully!');
      setIsEditing(false);
      refetch();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update personal details.');
    }
  };

  const opts = (list: string[]) => list.map((v) => ({ value: v, label: v }));

  return (
    <EditScreen
      title="Personal info"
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
          <FormField label="Full name" value={name} onChangeText={setName} />
          <Chips label="Gender" options={opts(['Male', 'Female', 'Other'])} value={gender} onChange={setGender} />
          <FormField label="Date of birth (YYYY-MM-DD)" value={dateOfBirth} onChangeText={setDateOfBirth} placeholder="YYYY-MM-DD" />
          <Chips label="Marital status" options={opts(['Single', 'Married', 'Divorced', 'Widowed'])} value={maritalStatus} onChange={setMaritalStatus} />
          <Chips label="Blood group" options={opts(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'])} value={bloodGroup} onChange={setBloodGroup} />
          <FormField label="Nationality" value={nationality} onChangeText={setNationality} />
          <FormField label="Religion" value={religion} onChangeText={setReligion} />
        </Card>
      ) : (
        <>
          <InfoCard title="Identity and demographics">
            <InfoRow label="Full name" value={p?.name} />
            <InfoRow label="Employee ID" value={p?.employeeId || p?.employeeCode || p?.id} />
            <InfoRow label="Gender" value={p?.gender} />
            <InfoRow label="Date of birth" value={formatDate(p?.dateOfBirth || p?.dob)} />
            <InfoRow label="Blood group" value={p?.bloodGroup} />
            <InfoRow label="Nationality" value={p?.nationality} />
            <InfoRow label="Marital status" value={p?.maritalStatus} />
            <InfoRow label="Religion" value={p?.religion} />
          </InfoCard>
          <InfoCard title="Account">
            <InfoRow label="Account status" value={p?.status} />
            <InfoRow label="Member since" value={formatDate(p?.createdAt)} />
          </InfoCard>
        </>
      )}
    </EditScreen>
  );
}
