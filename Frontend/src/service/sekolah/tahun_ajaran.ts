import api from '@/service/api_sekolah';

export const tahunAjaranService = {
  getAll: async (search?: string, limit?: number, page?: number) => {
    try {
      const response = await api.get('/tahun-ajaran', {
        params: {
          search,
          limit,
          page,
        },
      });
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  getAllOption: async () => {
    try {
      const response = await api.get('/tahun-ajaran/options');
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  getById: async (id: string) => {
    try {
      const response = await api.get(`/tahun-ajaran/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  create: async (data: any) => {
    try {
      const response = await api.post('/tahun-ajaran', data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  update: async (id: string, data: any) => {
    try {
      const response = await api.put(`/tahun-ajaran/${id}`, data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  delete: async (id: string) => {
    try {
      const response = await api.delete(`/tahun-ajaran/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
