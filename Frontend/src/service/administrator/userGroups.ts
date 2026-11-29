import api from '@/service/api_administrator';
import type { Navigation } from '@/types/navigation';

export interface UserGroup {
  id: number;
  name: string;
  description: string | null;
  allowedTabPaths: string[];
  activeUserCount: number;
  allowedTabCount: number;
  createdAt: string;
  updatedAt: string;
}

export const userGroupsService = {
  async list(params: { search?: string; page: number; limit: number }) {
    const response = await api.get('/administrator/user-groups', { params });
    return response.data.data as {
      list: UserGroup[];
      total: number;
      page: number;
      limit: number;
    };
  },
  async options() {
    const response = await api.get('/administrator/user-groups/access-options');
    return response.data.data as Navigation;
  },
  async create(payload: {
    name: string;
    description?: string;
    allowedTabPaths: string[];
  }) {
    const response = await api.post('/administrator/user-groups', payload);
    return response.data.data as UserGroup;
  },
  async update(
    id: number,
    payload: {
      name: string;
      description?: string;
      allowedTabPaths: string[];
    },
  ) {
    const response = await api.patch(`/administrator/user-groups/${id}`, payload);
    return response.data.data as UserGroup;
  },
  async remove(id: number) {
    const response = await api.delete(`/administrator/user-groups/${id}`);
    return response.data;
  },
};
