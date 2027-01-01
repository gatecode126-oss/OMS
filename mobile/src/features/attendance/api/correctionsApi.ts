import apiClient from '../../../shared/services/apiClient';
import { CorrectionPayload, CorrectionRequest } from '../types';

const URL = '/api/v1/attendance-corrections';
// A retried write would come back as "a pending request already exists" although the first one worked.
const NO_RETRY = { _retryCount: 2 } as object;

export const correctionsApi = {
  /** employeeId keeps managers and team leads to their own requests. */
  async list(employeeId: string): Promise<CorrectionRequest[]> {
    const response = await apiClient.get(URL, { params: { employeeId } });
    return response.data?.data || [];
  },
  async create(payload: CorrectionPayload) {
    await apiClient.post(URL, payload, NO_RETRY);
  },
  /** The server accepts this only while the request is "More Information Required". */
  async resubmit(id: string, payload: CorrectionPayload) {
    await apiClient.put(`${URL}/${id}`, payload, NO_RETRY);
  },
  async withdraw(id: string) {
    await apiClient.put(`${URL}/${id}`, { status: 'Cancelled', remarks: 'Cancelled by employee' }, NO_RETRY);
  },
};
