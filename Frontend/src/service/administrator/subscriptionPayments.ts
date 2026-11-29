import api from '@/service/api_administrator';

export type PaymentStatus =
  | 'PENDING_CONFIRMATION'
  | 'CONFIRMED'
  | 'CANCELLED';
export type PaymentMethod = 'BANK_TRANSFER' | 'CASH';

export interface SubscriptionPayment {
  id: string;
  transactionNumber: string;
  schoolId: number;
  schoolName: string | null;
  amount: string;
  currency: string;
  durationMonths: number;
  paidAt: string;
  method: PaymentMethod;
  reference: string | null;
  note: string | null;
  status: PaymentStatus;
  proofAvailable: boolean;
  proofRevision: number;
  recordedByName: string;
  confirmedAt: string | null;
  confirmedByName: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  createdAt: string;
  school?: {
    id: number;
    uuid: string;
    name: string | null;
    kabupaten_kota: string | null;
  } | null;
  subscriptionChange?: Record<string, unknown> | null;
  purpose?: 'INITIAL' | 'RENEWAL' | 'UNCLASSIFIED';
  brokerFees?: Array<{
    id: string;
    brokerId: number;
    brokerName: string;
    feeAmount: string;
    paid: string;
    outstanding: string;
  }>;
}

export interface SchoolOption {
  id: number;
  uuid: string;
  name: string | null;
  kabupaten_kota: string | null;
  subscription_start_at: string | null;
  subscription_end_at: string | null;
}

export interface PaymentFilters {
  sekolahId?: number;
  from?: string;
  until?: string;
  method?: PaymentMethod | '';
  status?: PaymentStatus | '';
  search?: string;
  page: number;
  limit: number;
}

export const subscriptionPaymentsService = {
  async list(filters: PaymentFilters) {
    const response = await api.get('/administrator/subscription-payments', {
      params: Object.fromEntries(
        Object.entries(filters).filter(([, value]) => value !== '' && value != null),
      ),
    });
    return response.data.data;
  },
  async summary() {
    const response = await api.get(
      '/administrator/subscription-payments/summary',
    );
    return response.data.data;
  },
  async schools(search?: string) {
    const response = await api.get(
      '/administrator/subscription-payments/school-options',
      { params: { search } },
    );
    return response.data.data as SchoolOption[];
  },
  async create(payload: Record<string, unknown>) {
    const response = await api.post(
      '/administrator/subscription-payments',
      payload,
    );
    return response.data.data as SubscriptionPayment;
  },
  async uploadProof(id: string, file: File) {
    const form = new FormData();
    form.append('proof', file);
    const response = await api.post(
      `/administrator/subscription-payments/${id}/proof`,
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return response.data.data;
  },
  async detail(id: string) {
    const response = await api.get(
      `/administrator/subscription-payments/${id}`,
    );
    return response.data.data as SubscriptionPayment;
  },
  async preview(id: string) {
    const response = await api.get(
      `/administrator/subscription-payments/${id}/confirmation-preview`,
    );
    return response.data.data;
  },
  async confirm(id: string, expectedRevision: string, expectedFeeRevision?: string) {
    const response = await api.post(
      `/administrator/subscription-payments/${id}/confirm`,
      { expectedRevision, expectedFeeRevision },
    );
    return response.data.data as SubscriptionPayment;
  },
  async cancel(id: string, reason: string) {
    const response = await api.post(
      `/administrator/subscription-payments/${id}/cancel`,
      { reason },
    );
    return response.data.data as SubscriptionPayment;
  },
  async proofUrl(id: string) {
    const response = await api.get(
      `/administrator/subscription-payments/${id}/proof`,
      { responseType: 'blob' },
    );
    return URL.createObjectURL(response.data);
  },
  async adjust(payload: {
    sekolahId: number;
    durationMonths: number;
    reason: string;
    expectedRevision?: string;
  }) {
    const response = await api.post(
      '/administrator/subscription-payments/adjustments',
      payload,
    );
    return response.data.data;
  },
};
