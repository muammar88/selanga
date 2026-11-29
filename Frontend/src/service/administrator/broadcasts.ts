import api from '@/service/api_administrator';

export interface Broadcast {
  id: string;
  title: string;
  body: string;
  source: 'MANUAL' | 'SYSTEM';
  senderName: string | null;
  audienceMode: 'SELECTED' | 'ALL_AT_SEND';
  recipientCount: number;
  readCount?: number;
  sentAt: string;
}

export interface BroadcastSchool {
  id: number;
  uuid: string;
  name: string | null;
  region: string | null;
}

export const broadcastsService = {
  async list(params: {
    search?: string;
    source?: string;
    page: number;
    limit: number;
  }) {
    const response = await api.get('/administrator/broadcasts', { params });
    return response.data.data as {
      list: Broadcast[];
      total: number;
      page: number;
      limit: number;
    };
  },
  async schools(params: { search?: string; page: number; limit: number }) {
    const response = await api.get('/administrator/broadcasts/school-options', {
      params,
    });
    return response.data.data as {
      list: BroadcastSchool[];
      total: number;
      page: number;
      limit: number;
    };
  },
  async create(payload: {
    title: string;
    body: string;
    mode: 'SELECTED' | 'ALL_AT_SEND';
    schoolUuids?: string[];
    requestKey: string;
  }) {
    const response = await api.post('/administrator/broadcasts', payload);
    return response.data.data as Broadcast;
  },
  async detail(id: string) {
    const response = await api.get(`/administrator/broadcasts/${id}`);
    return response.data.data as Broadcast;
  },
  async recipients(id: string, page: number, limit = 10) {
    const response = await api.get(
      `/administrator/broadcasts/${id}/recipients`,
      { params: { page, limit } },
    );
    return response.data.data as {
      list: Array<{
        id: string;
        schoolName: string | null;
        schoolUuid: string;
        readAt: string | null;
      }>;
      total: number;
      page: number;
      limit: number;
    };
  },
};
