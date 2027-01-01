/** Document vault: GET/POST /api/v1/documents, same payload as the web portal. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import apiClient from '../../shared/services/apiClient';
import useOfflineStore from '../../shared/store/offlineStore';

export interface VaultDocument {
  id: string;
  name: string;
  documentScope: 'PROJECT' | 'GENERAL';
  type?: string;
  size?: string;
  uploadDate?: string;
  projectName?: string;
  category?: string;
  fileUrl?: string;
}

const list = async <T,>(url: string): Promise<T[]> => {
  const res = await apiClient.get(url);
  const data = res.data?.data ?? res.data;
  return Array.isArray(data) ? data : [];
};

export const useVaultDocuments = (enabled = true) => {
  const online = useOfflineStore((s) => s.isConnected);
  return useQuery({ queryKey: ['documents', 'vault'], queryFn: () => list<VaultDocument>('/api/v1/documents'), enabled: enabled && online, staleTime: 60_000 });
};

export const useDepartments = () => useQuery({ queryKey: ['departments'], queryFn: () => list<{ id: string; name: string }>('/api/v1/departments'), staleTime: 10 * 60_000 });

export const useUploadDocument = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (payload: Record<string, unknown>) => apiClient.post('/api/v1/documents', payload),
    // Also after a failure: a timed-out upload may still have been saved.
    onSettled: () => client.invalidateQueries({ queryKey: ['documents'] }),
  });
};

export const countDownload = (id: string) => apiClient.patch(`/api/v1/documents/${id}/download`);
