import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import useAuthStore from '../../../shared/store/authStore';
import useOfflineStore from '../../../shared/store/offlineStore';
import { correctionsApi } from '../api/correctionsApi';
import { CorrectionPayload } from '../types';

export const useCorrections = () => {
  const userId = useAuthStore((s) => s.user?.id);
  const isConnected = useOfflineStore((s) => s.isConnected);
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['attendance-corrections', userId],
    queryFn: () => correctionsApi.list(userId as string),
    enabled: isConnected && !!userId,
  });

  const online = () => {
    if (!isConnected) throw new Error('You are offline. Connect to the internet and try again.');
  };
  const onSettled = () => queryClient.invalidateQueries({ queryKey: ['attendance-corrections'] });

  const save = useMutation({
    mutationFn: async ({ id, payload }: { id?: string; payload: CorrectionPayload }) => {
      online();
      await (id ? correctionsApi.resubmit(id, payload) : correctionsApi.create(payload));
    },
    onSettled,
  });
  const withdraw = useMutation({
    mutationFn: async (id: string) => {
      online();
      await correctionsApi.withdraw(id);
    },
    onSettled,
  });

  return { requests: query.data ?? [], loading: query.isLoading, error: query.error, hasData: !!query.data, refetch: query.refetch, save, withdraw };
};

export const errorText = (e: any): string => e?.response?.data?.message || e?.message || 'Something went wrong.';
