import React, { useEffect, useState } from 'react';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import { documentFileUrl } from '../../utils/documentUrl';
import { Download, X, Eye } from 'lucide-react';

const DocumentPreview = ({ doc, isOpen, onClose, onDownloadDoc }) => {
  // Stored files need a short-lived link; inline data is shown as it is
  const inline = doc?.fileUrl?.startsWith('data:') ? doc.fileUrl : null;
  const [signed, setSigned] = useState(null);
  useEffect(() => {
    setSigned(null);
    if (!isOpen || !doc?.fileUrl || inline) return undefined;
    let current = true;
    documentFileUrl(doc.id).then(url => current && setSigned(url)).catch(() => {});
    return () => { current = false; };
  }, [isOpen, doc?.id, doc?.fileUrl, inline]);

  if (!doc) return null;

  const fileUrl = inline || signed;
  const isImage = doc.type === 'PNG' || doc.type === 'JPG' || doc.type === 'JPEG' || (doc.fileUrl && /\.(png|jpg|jpeg|gif|webp)$/i.test(doc.fileUrl));
  const isPdf = doc.type === 'PDF' || (doc.fileUrl && /\.pdf$/i.test(doc.fileUrl));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={doc.name || 'Document Preview'}
      size="md"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '8px' }}>
        
        {/* Preview Frame */}
        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          minHeight: '380px', 
          width: '100%', 
          overflow: 'hidden', 
          background: 'rgba(0,0,0,0.15)', 
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-color-dark)'
        }}>
          {isImage ? (
            <img 
              src={fileUrl} 
              alt={doc.name} 
              style={{ maxWidth: '100%', maxHeight: '60vh', objectFit: 'contain', borderRadius: '4px' }} 
            />
          ) : isPdf ? (
            <iframe 
              src={fileUrl} 
              title={doc.name} 
              style={{ width: '100%', height: '60vh', border: 'none', borderRadius: '4px' }} 
            />
          ) : (
            <div style={{ textAlign: 'center', padding: '32px' }}>
              <Eye size={48} style={{ color: 'var(--text-secondary)', marginBottom: '16px', opacity: 0.3 }} />
              <p style={{ color: 'var(--text-secondary)', marginBottom: '16px', fontSize: '0.85rem' }}>
                Preview is not supported for this file format ({doc.type}).
              </p>
              <Button onClick={() => { onDownloadDoc(doc); onClose(); }}>
                Download File
              </Button>
            </div>
          )}
        </div>

        {/* Action Panel */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Size: {doc.size} | Version {doc.version}
          </span>
          <div style={{ display: 'flex', gap: '8px' }}>
            <Button variant="secondary" size="sm" onClick={onClose}>Close</Button>
            <Button variant="primary" size="sm" icon={Download} onClick={() => { onDownloadDoc(doc); onClose(); }}>Download</Button>
          </div>
        </div>

      </div>
    </Modal>
  );
};

export default DocumentPreview;
