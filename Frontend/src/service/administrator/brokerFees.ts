import api from '@/service/api_administrator';

export interface FeeAccrual {
  id: string;
  brokerId: number;
  brokerName: string;
  schoolId: number;
  schoolName: string | null;
  transactionNumber: string;
  feeAmount: string;
  paid: string;
  outstanding: string;
  balanceStatus: 'BELUM_DIBAYAR' | 'SEBAGIAN' | 'LUNAS';
  accruedAt: string;
}

export interface BrokerFeePayment {
  id: string;
  paymentNumber: string;
  brokerId: number;
  brokerName: string;
  amount: string;
  paidAt: string;
  method: 'BANK_TRANSFER' | 'CASH';
  reference: string | null;
  note: string | null;
  recordedByName: string;
  status: 'POSTED' | 'VOIDED';
  voidReason: string | null;
  allocations?: Array<{
    accrualId: string;
    amount: string;
    schoolName: string | null;
    transactionNumber: string;
  }>;
}

export const brokerFeesService = {
  async accruals(params: {
    brokerId?: number;
    sekolahId?: number;
    transactionNumber?: string;
    balanceStatus?: string;
    page: number;
    limit: number;
  }) {
    const response = await api.get('/administrator/broker-fees', { params });
    return response.data.data as {
      list: FeeAccrual[];
      total: number;
      page: number;
      limit: number;
      summary: { totalFee: string; paid: string; outstanding: string };
    };
  },
  async payments(params: {
    search?: string;
    status?: string;
    page: number;
    limit: number;
  }) {
    const response = await api.get('/administrator/broker-fee-payments', {
      params,
    });
    return response.data.data as {
      list: BrokerFeePayment[];
      total: number;
      page: number;
      limit: number;
      summary: { totalAmount: string };
    };
  },
  async createPayment(payload: Record<string, unknown>) {
    const response = await api.post('/administrator/broker-fee-payments', payload);
    return response.data.data as BrokerFeePayment;
  },
  async payment(id: string) {
    const response = await api.get(`/administrator/broker-fee-payments/${id}`);
    return response.data.data as BrokerFeePayment;
  },
  async void(id: string, reason: string) {
    const response = await api.post(
      `/administrator/broker-fee-payments/${id}/void`,
      { reason },
    );
    return response.data.data as BrokerFeePayment;
  },
};
