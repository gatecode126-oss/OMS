/** Upload to the vault. Fields and payload mirror the web UploadDocumentModal. */
import React, { useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { FileUp } from 'lucide-react-native';
import { Card, FormField, PrimaryButton } from '../../shared/components/ui';
import { toast } from '../../shared/components/Toast';
import { Chips } from '../profile/components/Chips';
import { useProjects } from '../projects/hooks/useProjectsData';
import { useDepartments, useUploadDocument } from './api';
import { sizeLabel } from './size';

const CATEGORIES = {
  PROJECT: ['Design Files', 'API Documentation', 'Technical Documents', 'Requirement Documents', 'Contracts', 'Project Reports', 'Architecture Diagrams'],
  GENERAL: ['HR', 'Finance', 'Legal', 'Company Policies', 'Training Materials', 'Templates', 'Others'],
};
// The web also offers hand-picked employees; that needs an employee picker the app does not have.
const VISIBILITY = {
  PROJECT: ['Project Members', 'Project Managers', 'Specific Roles'],
  GENERAL: ['Company Wide', 'Department Only', 'Private'],
};
const ROLES = [
  ['super_admin', 'Super Admin'], ['company_admin', 'Company Admin'], ['branch_admin', 'Branch Admin'], ['manager', 'Manager'],
  ['team_leader', 'Team Leader'], ['hr', 'HR Admin'], ['employee', 'Employee'],
];
// shortcut: the file is sent as base64 in JSON and may be stored inline (16 MB record limit); raise with a direct file upload.
const MAX_BYTES = 10 * 1024 * 1024;

const same = (list: string[]) => list.map((v) => ({ value: v, label: v }));

export const UploadForm = ({ onDone }: { onDone: () => void }) => {
  const [scope, setScope] = useState<'GENERAL' | 'PROJECT'>('GENERAL');
  const [file, setFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [category, setCategory] = useState('HR');
  const [projectId, setProjectId] = useState('');
  const [department, setDepartment] = useState('');
  const [visibility, setVisibility] = useState('Company Wide');
  const [roles, setRoles] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const { data: projects = [] } = useProjects();
  const { data: departments = [] } = useDepartments();
  const upload = useUploadDocument();

  const changeScope = (next: 'GENERAL' | 'PROJECT') => {
    setScope(next);
    setCategory(CATEGORIES[next][0]);
    setVisibility(VISIBILITY[next][0]);
  };

  const pick = async () => {
    const res = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
    const asset = res.canceled ? null : res.assets[0];
    if (!asset) return;
    if ((asset.size ?? 0) > MAX_BYTES) return toast.error('Choose a file under 10 MB.');
    setFile(asset);
    setName(asset.name.replace(/\.[^.]+$/, ''));
  };

  const submit = async () => {
    if (!name.trim()) return toast.error('Document name is required.');
    if (!file) return toast.error('Please choose a file to upload.');
    if (scope === 'PROJECT' && !projectId) return toast.error('Select a project.');
    if (visibility === 'Department Only' && !department) return toast.error('Select a department.');
    setBusy(true);
    try {
      const base64 = await FileSystem.readAsStringAsync(file.uri, { encoding: FileSystem.EncodingType.Base64 });
      const ext = file.name.includes('.') ? file.name.split('.').pop()! : 'bin';
      const project = projects.find((p: any) => p.id === projectId) as any;
      await upload.mutateAsync({
        name: name.trim(),
        description,
        tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
        documentScope: scope,
        projectId: scope === 'PROJECT' ? projectId : null,
        projectName: scope === 'PROJECT' ? project?.name ?? '' : null,
        departmentId: scope === 'GENERAL' ? department : null,
        departmentName: scope === 'GENERAL' ? department : null,
        category,
        visibility,
        visibilityDetails: { roles: visibility === 'Specific Roles' ? roles : [], userIds: [] },
        type: ext.toUpperCase(),
        size: sizeLabel(file.size ?? Math.round((base64.length * 3) / 4)),
        fileUrl: `data:${file.mimeType || 'application/octet-stream'};base64,${base64}`,
      });
      toast.success('Document uploaded successfully.');
      onDone();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to upload document.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card title="Upload document" style={{ gap: 8 }}>
      <Chips label="Location" options={[{ value: 'GENERAL', label: 'General' }, { value: 'PROJECT', label: 'Project' }]} value={scope} onChange={(v) => changeScope(v as 'GENERAL' | 'PROJECT')} />
      <PrimaryButton kind="soft" icon={FileUp} title={file ? file.name : 'Choose file'} onPress={pick} />
      <FormField label="Title" value={name} onChangeText={setName} />
      <FormField label="Description (optional)" value={description} onChangeText={setDescription} multiline />
      <FormField label="Tags (comma separated)" value={tags} onChangeText={setTags} autoCapitalize="none" />
      {scope === 'PROJECT' ? (
        <Chips label="Project" options={projects.map((p: any) => ({ value: p.id, label: p.name }))} value={projectId} onChange={setProjectId} />
      ) : (
        <Chips label="Department (optional)" options={departments.map((d) => ({ value: d.name, label: d.name }))} value={department} onChange={(v) => setDepartment(v === department ? '' : v)} />
      )}
      <Chips label="Category" options={same(CATEGORIES[scope])} value={category} onChange={setCategory} />
      <Chips label="Visibility" options={same(VISIBILITY[scope])} value={visibility} onChange={setVisibility} />
      {visibility === 'Specific Roles' && (
        <Chips label="Roles" options={ROLES.map(([value, label]) => ({ value, label }))} value={roles} onChange={(v) => setRoles(roles.includes(v) ? roles.filter((r) => r !== v) : [...roles, v])} />
      )}
      <PrimaryButton title="Upload" onPress={submit} loading={busy} />
      <PrimaryButton kind="soft" title="Cancel" onPress={onDone} disabled={busy} />
    </Card>
  );
};
