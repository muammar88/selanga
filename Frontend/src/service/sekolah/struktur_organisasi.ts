import api from '@/service/api_sekolah';

export const strukturOrganisasiService = {
  getAll: async (search?: string, limit?: number, page?: number) => {
    try {
      const response = await api.get('/struktur-organisasi', {
        params: { search, limit, page },
      });
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  getOptions: async () => {
    try {
      const response = await api.get('/struktur-organisasi/options');
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  getById: async (id: number) => {
    try {
      const response = await api.get(`/struktur-organisasi/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  create: async (data: any) => {
    try {
      const response = await api.post('/struktur-organisasi', data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  update: async (id: number, data: any) => {
    try {
      const response = await api.put(`/struktur-organisasi/${id}`, data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  delete: async (id: number) => {
    try {
      const response = await api.delete(`/struktur-organisasi/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
