/** Emergency contact. */
import React, { useState, useEffect } from 'react';
import { Linking } from 'react-native';
import { Phone } from 'lucide-react-native';
import { Card, Empty, FormField, PrimaryButton } from '../../../src/shared/components/ui';
import useAuthStore from '../../../src/shared/store/authStore';
import { toast } from '../../../src/shared/components/Toast';
import { InfoCard, InfoRow, EditScreen, useProfile, useEmergencyContacts, useUpdateProfile } from '../../../src/features/profile';
export default function EmergencyContactsScreen() {

  const { data: profile, isLoading: isProfileLoading, refetch } = useProfile();
  const { data: apiContacts, isLoading: isContactsLoading } = useEmergencyContacts();
  const authUser = useAuthStore((s) => s.user);
  const updateProfileMutation = useUpdateProfile();

  const p = profile || authUser;

  // Normalized contact representation
  const [contacts, setContacts] = useState<any[]>([]);
  const [isEditing, setIsEditing] = useState(false);

  // Form states for primary contact
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneAlt, setPhoneAlt] = useState('');

  const isLoading = isProfileLoading || isContactsLoading;

  useEffect(() => {
    // 1. Gather contacts from API or profile fallback
    const resolved: any[] = [];
    if (apiContacts && apiContacts.length > 0) {
      resolved.push(...apiContacts);
    } else if (p?.emergencyContactName) {
      resolved.push({
        name: p.emergencyContactName,
        relationship: p.emergencyContactRelation || '',
        primaryPhone: p.emergencyContactPhone || '',
        alternatePhone: p.emergencyContactPhoneAlt || '',
      });
    }
    setContacts(resolved);

    // 2. Pre-fill form fields
    if (resolved.length > 0) {
      setName(resolved[0].name || '');
      setRelationship(resolved[0].relationship || '');
      setPhone(resolved[0].primaryPhone || '');
      setPhoneAlt(resolved[0].alternatePhone || '');
    } else {
      setName('');
      setRelationship('');
      setPhone('');
      setPhoneAlt('');
    }
  }, [apiContacts, p, isEditing]);

  const handleCall = (phoneNumber?: string) => {
    if (phoneNumber) {
      Linking.openURL(`tel:${phoneNumber}`).catch((err) => console.error("Couldn't make call", err));
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error('Contact Name is required.');
      return;
    }
    if (!relationship.trim()) {
      toast.error('Relationship is required.');
      return;
    }
    if (!phone.trim()) {
      toast.error('Primary Phone is required.');
      return;
    }

    try {
      await updateProfileMutation.mutateAsync({
        employeeId: p?.id ?? authUser?.id ?? '',
        data: {
          emergencyContactName: name.trim(),
          emergencyContactRelation: relationship.trim(),
          emergencyContactPhone: phone.trim(),
          emergencyContactPhoneAlt: phoneAlt.trim(),
        },
      });
      toast.success('Emergency contact updated successfully!');
      setIsEditing(false);
      refetch();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update emergency contact.');
    }
  };

  return (
    <EditScreen
      title="Emergency contact"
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
          <FormField label="Contact name (required)" value={name} onChangeText={setName} />
          <FormField label="Relationship (required)" value={relationship} onChangeText={setRelationship} placeholder="e.g. Spouse, Father, Mother" />
          <FormField label="Primary phone (required)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <FormField label="Alternate phone" value={phoneAlt} onChangeText={setPhoneAlt} keyboardType="phone-pad" />
        </Card>
      ) : (
        contacts.length === 0 ? (
          <Empty icon={Phone} title="No emergency contact" detail="Add a name, phone and relationship." action={profile ? 'Add contact' : undefined} onAction={() => setIsEditing(true)} />
        ) : (
          contacts.map((contact, idx) => (
            <InfoCard key={contact.id || idx} title={contact.relationship ? `${contact.name} (${contact.relationship})` : contact.name}>
              <InfoRow label="Contact name" value={contact.name} />
              <InfoRow label="Relationship" value={contact.relationship} />
              <InfoRow label="Primary phone" value={contact.primaryPhone || contact.phone} />
              <InfoRow label="Alternate phone" value={contact.alternatePhone} />
              {(contact.primaryPhone || contact.phone) && (
                <PrimaryButton kind="soft" icon={Phone} title="Call contact" onPress={() => handleCall(contact.primaryPhone || contact.phone)} style={{ marginTop: 10 }} />
              )}
            </InfoCard>
          ))
        )
      )}
    </EditScreen>
  );
}
