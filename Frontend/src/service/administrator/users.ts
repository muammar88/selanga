import api from '@/service/api_administrator';

export interface PlatformUser {
  id: number;
  fullname: string;
  username: string;
  systemRole: 'ADMINISTRATOR' | 'GROUP_USER';
  isActive: boolean;
  groupId: number | null;
  group: {
    id: number;
    name: string;
    description: string | null;
    allowedTabPaths: string[];
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformUserPayload {
  fullname: string;
  username: string;
  groupId: number;
  password?: string;
}

export const usersService = {
  async list(params: { search?: string; page: number; limit: number }) {
    const response = await api.get('/user', { params });
    return response.data.data as {
      list: PlatformUser[];
      total: number;
      page: number;
      limit: number;
    };
  },
  async create(payload: PlatformUserPayload) {
    const response = await api.post('/user', payload);
    return response.data.data as PlatformUser;
  },
  async update(id: number, payload: Partial<PlatformUserPayload>) {
    const response = await api.patch(`/user/${id}`, payload);
    return response.data.data as PlatformUser;
  },
  async remove(id: number) {
    return (await api.delete(`/user/${id}`)).data;
  },
};
