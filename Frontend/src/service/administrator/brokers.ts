import api from '@/service/api_administrator';

export interface Broker {
  id: number;
  name: string;
  phone: string | null;
  bankName: string | null;
  accountNumber: string | null;
  accountHolder: string | null;
  note: string | null;
  isActive: boolean;
  archivedAt: string | null;
  totalFee?: string;
  paid?: string;
  outstanding?: string;
  relatedSchools: Array<{
    schoolId: number | null;
    schoolName: string | null;
    feeAmount: string;
    isActive: boolean;
  }>;
}

export interface BrokerPayload {
  name: string;
  phone?: string;
  bankName?: string;
  accountNumber?: string;
  accountHolder?: string;
  note?: string;
}

export const brokersService = {
  async list(params: { search?: string; page: number; limit: number }) {
    const response = await api.get('/administrator/brokers', { params });
    return response.data.data as {
      list: Broker[];
      total: number;
      page: number;
      limit: number;
    };
  },
  async options(search?: string, includeArchivedWithDebt = false) {
    const response = await api.get('/administrator/broker-options', {
      params: {
        search,
        includeArchivedWithDebt: includeArchivedWithDebt ? 'true' : undefined,
      },
    });
    return response.data.data as Array<{
      id: number;
      name: string;
      isActive: boolean;
      outstanding: string;
    }>;
  },
  async create(payload: BrokerPayload) {
    const response = await api.post('/administrator/brokers', payload);
    return response.data.data as Broker;
  },
  async update(id: number, payload: BrokerPayload) {
    const response = await api.patch(`/administrator/brokers/${id}`, payload);
    return response.data.data as Broker;
  },
  async archive(id: number) {
    const response = await api.post(`/administrator/brokers/${id}/archive`);
    return response.data.data as Broker;
  },
};
