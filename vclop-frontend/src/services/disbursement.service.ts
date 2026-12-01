import { api } from '@/lib/axios';
import type { ApiResponse } from '@/types/api.types';

export interface DisbursementTransaction {
  id: string;
  entityType: 'LOAN' | 'TRANSPORT' | 'EXPENSE' | 'STAFF_LOAN' | 'SALARY' | 'BONUS' | 'OTHER';
  entityId: string;
  recipientType: 'CUSTOMER' | 'EMPLOYEE' | 'VENDOR' | 'OTHER';
  recipientId: string;
  recipientName: string;
  amount: number;
  currency: string;
  purpose: string;
  accountNumber: string;
  accountName: string;
  bankCode: string;
  bankName: string;
  paystackTransferCode: string | null;
  paystackRecipientCode: string | null;
  paystackReference: string | null;
  paystackStatus: string | null;
  status: 'PENDING' | 'PROCESSING' | 'SUCCESS' | 'FAILED';
  initiatedById: string | null;
  initiatedAt: Date;
  completedAt: Date | null;
  failureReason: string | null;
  retryCount: number;
  lastRetryAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export const disbursementService = {
  async list(status?: string, entityType?: string): Promise<DisbursementTransaction[]> {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (entityType) params.append('entityType', entityType);
    
    const { data } = await api.get<ApiResponse<DisbursementTransaction[]>>(
      `/disbursements?${params.toString()}`
    );
    return data.data || [];
  },

  async getById(id: string): Promise<DisbursementTransaction> {
    const { data } = await api.get<ApiResponse<DisbursementTransaction>>(`/disbursements/${id}`);
    return data.data!;
  },

  async retry(id: string): Promise<DisbursementTransaction> {
    const { data } = await api.post<ApiResponse<DisbursementTransaction>>(`/disbursements/${id}/retry`);
    return data.data!;
  },

  async sync(id: string): Promise<DisbursementTransaction> {
    const { data } = await api.post<ApiResponse<DisbursementTransaction>>(`/disbursements/${id}/sync`);
    return data.data!;
  },
};
