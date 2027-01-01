/** Stats, file list and upload. Layout: design/Documents.dc.html */
import React, { useState } from 'react';
import { View } from 'react-native';
import dayjs from 'dayjs';
import { Database, FileText, Upload } from 'lucide-react-native';
import { Card, Empty, ListRow, PrimaryButton, Query, StatTile, StatusPill } from '../../shared/components/ui';
import { decodeHtml } from '../notifications/decodeHtml';
import { useVaultDocuments } from './api';
import { openDocument } from './openDocument';
import { totalSize } from './size';
import { UploadForm } from './UploadForm';

export const Vault = () => {
  const { data, isLoading, error, refetch } = useVaultDocuments();
  const [uploading, setUploading] = useState(false);
  const docs = data || [];
  const project = docs.filter((d) => d.documentScope === 'PROJECT').length;
  const used = totalSize(docs.map((d) => d.size));

  return (
    <Query loading={isLoading} error={error} hasData={!!data} onRetry={refetch} skeleton={[110, 160]}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <StatTile icon={FileText} value={docs.length} label="Files" caption={`${project} project · ${docs.length - project} general`} />
        <StatTile icon={Database} tone="sky" value={used.value} label="Used" caption={used.unit} />
      </View>
      {docs.length ? (
        <Card title="Files">
          {docs.map((d, i) => {
            const name = decodeHtml(d.name);
            return (
              <ListRow
                key={d.id}
                icon={FileText}
                title={name}
                caption={[d.documentScope === 'PROJECT' ? decodeHtml(d.projectName) || 'Project' : 'General', decodeHtml(d.category), d.uploadDate && dayjs(d.uploadDate).format('D MMM')].filter(Boolean).join(' · ')}
                right={d.size ? <StatusPill label={d.size} /> : undefined}
                onPress={() => openDocument(d, name)}
                last={i === docs.length - 1}
              />
            );
          })}
        </Card>
      ) : (
        <Empty title="No files yet" detail="Documents shared with you appear here." />
      )}
      {uploading ? <UploadForm onDone={() => setUploading(false)} /> : <PrimaryButton icon={Upload} title="Upload document" onPress={() => setUploading(true)} />}
    </Query>
  );
};
