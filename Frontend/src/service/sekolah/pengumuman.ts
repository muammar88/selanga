import api from '@/service/api_sekolah';

export const pengumumanService = {
  async getAll(search: string = '', status?: string, limit: number = 10, page: number = 1) {
    const response = await api.get('/pengumuman', {
      params: { search, status, limit, page },
    });
    return response.data;
  },

  async create(data: any) {
    const response = await api.post('/pengumuman', data);
    return response.data;
  },

  async update(id: number, data: any) {
    const response = await api.patch(`/pengumuman/${id}`, data);
    return response.data;
  },

  async delete(id: number) {
    const response = await api.delete(`/pengumuman/${id}`);
    return response.data;
  },

  async publish(id: number) {
    const response = await api.patch(`/pengumuman/${id}/publish`);
    return response.data;
  },

  async archive(id: number) {
    const response = await api.patch(`/pengumuman/${id}/archive`);
    return response.data;
  },
};
