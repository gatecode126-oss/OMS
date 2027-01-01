/** Vault files plus identity numbers and verification uploads. Layout: design/Documents.dc.html */
import React, { useState, useEffect } from 'react';
import { Linking, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { Eye, IdCard, Pencil, Trash2, Upload } from 'lucide-react-native';
import { Card, FormField, ListRow, PrimaryButton, Query, ScreenScaffold } from '../../../src/shared/components/ui';
import useAuthStore from '../../../src/shared/store/authStore';
import useUserPermissions from '../../../src/shared/hooks/useUserPermissions';
import { toast } from '../../../src/shared/components/Toast';
import ImageKitUploadService from '../../../src/shared/services/imagekitUploadService';
import { useProfile, useUpdateProfile, InfoCard, InfoRow } from '../../../src/features/profile';
import { Vault } from '../../../src/features/documents/Vault';

const AADHAAR_REGEX = /^\d{12}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

const DOCUMENT_CATEGORIES = [
  'Aadhaar Card',
  'PAN Card',
  'Passport',
  'Driving License',
  'Voter ID',
] as const;

type DocCategory = typeof DOCUMENT_CATEGORIES[number];

export default function DocumentsScreen() {

  const queryClient = useQueryClient();
  const { data: profile, isLoading, refetch } = useProfile();
  const authUser = useAuthStore((s) => s.user);
  const updateProfileMutation = useUpdateProfile();
  const { hasPermission } = useUserPermissions();

  const p = profile || authUser;

  const [isEditing, setIsEditing] = useState(false);
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [panNumber, setPanNumber] = useState('');
  const [localDocs, setLocalDocs] = useState<any[]>([]);

  const [uploadingCategory, setUploadingCategory] = useState<DocCategory | null>(null);

  useEffect(() => {
    if (p) {
      setAadhaarNumber(p.aadhaarNumber || '');
      setPanNumber(p.panNumber || '');
      setLocalDocs(p.documents || []);
    }
  }, [p, isEditing]);

  const handleCancel = () => {
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (aadhaarNumber.trim() && !AADHAAR_REGEX.test(aadhaarNumber.trim())) {
      toast.error('Aadhaar Number must be a 12-digit number.');
      return;
    }
    if (panNumber.trim() && !PAN_REGEX.test(panNumber.toUpperCase().trim())) {
      toast.error('Please enter a valid 10-character PAN number (e.g. ABCDE1234F).');
      return;
    }

    try {
      await updateProfileMutation.mutateAsync({
        employeeId: p?.id ?? authUser?.id ?? '',
        data: {
          aadhaarNumber: aadhaarNumber.trim(),
          panNumber: panNumber.toUpperCase().trim(),
          documents: localDocs,
        },
      });
      toast.success('Identity details and documents saved successfully!');
      setIsEditing(false);
      refetch();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save identity documents.');
    }
  };

  const handleUploadDocument = async (category: DocCategory) => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      toast.error('Gallery permission is required to upload documents.');
      return;
    }

    setUploadingCategory(category);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.7,
        base64: false,
      });

      if (!result.canceled && result.assets?.[0]?.uri) {
        const localUri = result.assets[0].uri;
        const fileName = `${category.replace(/\s+/g, '_')}_${Date.now()}.jpg`;
        const mimeType = result.assets[0].mimeType || 'image/jpeg';

        // Fetch ImageKit upload credentials from the backend
        const authParams = await ImageKitUploadService.fetchAuthParams();

        // Perform the direct upload to ImageKit with full progress hooks
        const uploadRes = await ImageKitUploadService.upload(
          localUri,
          fileName,
          mimeType,
          authParams,
          () => {}
        );
        
        // Remove existing document of the same category if exists
        const filteredDocs = localDocs.filter((d) => d.category !== category);

        const newDocObj = {
          category,
          fileName: uploadRes.name || fileName,
          uploadDate: new Date().toISOString(),
          fileType: uploadRes.fileType || mimeType,
          downloadUrl: uploadRes.url,
          imageKitFileId: uploadRes.fileId,
          imageKitFilePath: uploadRes.filePath,
        };

        const updatedDocs = [...filteredDocs, newDocObj];
        setLocalDocs(updatedDocs);
        toast.success(`${category} attached successfully. Press Save to upload.`);
      }
    } catch (err: any) {
      console.error('Failed to upload file to ImageKit:', err);
      toast.error(err?.message || 'Failed to upload document.');
    } finally {
      setUploadingCategory(null);
    }
  };

  const handleDeleteDocument = (category: DocCategory) => {
    const updated = localDocs.filter((d) => d.category !== category);
    setLocalDocs(updated);
    toast.info(`${category} removed from local list. Press Save to apply.`);
  };

  const handlePreview = (url?: string) => {
    if (url) {
      Linking.openURL(url).catch((err) => {
        console.error("Couldn't open URL", err);
        toast.error('Failed to open document preview.');
      });
    } else {
      toast.info('No document preview available.');
    }
  };

  return (
    <ScreenScaffold
      title="Documents"
      onRefresh={() => Promise.all([refetch(), queryClient.invalidateQueries({ queryKey: ['documents'] })])}
      footer={
        isEditing ? (
          <View style={{ flexDirection: 'row', gap: 10, paddingVertical: 8 }}>
            <PrimaryButton kind="soft" title="Cancel" onPress={handleCancel} style={{ flex: 1 }} />
            <PrimaryButton kind="blue" title="Save" onPress={handleSave} loading={updateProfileMutation.isPending} disabled={!!uploadingCategory} style={{ flex: 1 }} />
          </View>
        ) : undefined
      }
    >
      {hasPermission('document_management', 'read') && <Vault />}

      <Query loading={isLoading} hasData={!isLoading} onRetry={refetch}>
        <InfoCard
          title="Identity"
          action={!isEditing && profile ? <PrimaryButton small kind="soft" icon={Pencil} title="Edit" onPress={() => setIsEditing(true)} style={{ minHeight: 48 }} /> : undefined}
        >
          {isEditing ? (
            <View style={{ gap: 10 }}>
              <FormField label="Aadhaar number" value={aadhaarNumber} onChangeText={setAadhaarNumber} keyboardType="numeric" maxLength={12} placeholder="12 digits" />
              <FormField label="PAN number" value={panNumber} onChangeText={setPanNumber} autoCapitalize="characters" maxLength={10} placeholder="e.g. ABCDE1234F" />
            </View>
          ) : (
            <>
              <InfoRow label="Aadhaar number" value={p?.aadhaarNumber} />
              <InfoRow label="PAN number" value={p?.panNumber} />
            </>
          )}
        </InfoCard>

        <Card title="Verification documents">
          {DOCUMENT_CATEGORIES.map((category, i) => {
            const doc = localDocs.find((d) => d.category === category);
            const isUnsaved = doc && !profile?.documents?.some((d: any) => d.category === category && d.downloadUrl === doc.downloadUrl);
            return (
              <ListRow
                key={category}
                icon={IdCard}
                title={category}
                caption={doc ? (isUnsaved ? 'Attached, not saved' : 'Uploaded') : 'No document uploaded'}
                last={i === DOCUMENT_CATEGORIES.length - 1}
              >
                {doc ? <PrimaryButton small kind="soft" icon={Eye} title="View" onPress={() => handlePreview(doc.downloadUrl)} style={{ minHeight: 48 }} /> : null}
                {isEditing ? <PrimaryButton small kind="soft" icon={Upload} title="Upload" loading={uploadingCategory === category} disabled={!!uploadingCategory} onPress={() => handleUploadDocument(category)} style={{ minHeight: 48 }} /> : null}
                {isEditing && doc ? <PrimaryButton small kind="soft" icon={Trash2} title="Remove" onPress={() => handleDeleteDocument(category)} style={{ minHeight: 48 }} /> : null}
              </ListRow>
            );
          })}
        </Card>
      </Query>
    </ScreenScaffold>
  );
}
