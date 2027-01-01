/** View/edit shell shared by the profile forms. */
import React from 'react';
import { View } from 'react-native';
import { Pencil } from 'lucide-react-native';
import { PrimaryButton, Query, ScreenScaffold } from '../../../shared/components/ui';

export const EditScreen = ({ title, editing, loading, canEdit, saving, onEdit, onCancel, onSave, onRetry, children }: {
  title: string;
  editing: boolean;
  loading: boolean;
  /** False until the server profile is loaded, so blanks are never saved over real data. */
  canEdit: boolean;
  saving: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSave: () => void;
  onRetry: () => void;
  children: React.ReactNode;
}) => (
  <ScreenScaffold
    title={title}
    onRefresh={editing ? undefined : onRetry}
    footer={
      <View style={{ flexDirection: 'row', gap: 10, paddingVertical: 8 }}>
        {editing ? (
          <>
            <PrimaryButton kind="soft" title="Cancel" onPress={onCancel} style={{ flex: 1 }} />
            <PrimaryButton kind="blue" title="Save" onPress={onSave} loading={saving} style={{ flex: 1 }} />
          </>
        ) : (
          <PrimaryButton icon={Pencil} title="Edit" onPress={onEdit} disabled={!canEdit} style={{ flex: 1 }} />
        )}
      </View>
    }
  >
    <Query loading={loading} hasData={!loading} onRetry={onRetry}>{children}</Query>
  </ScreenScaffold>
);
