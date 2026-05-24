import api from '@/service/api_sekolah';

export const ekstrakulikulerService = {
  getAll: async (search?: string, limit?: number, page?: number) => {
    try {
      const response = await api.get('/ekstrakurikuler', {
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
      const response = await api.get('/ekstrakurikuler/options');
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  getById: async (id: number) => {
    try {
      const response = await api.get(`/ekstrakurikuler/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  create: async (data: any) => {
    try {
      const response = await api.post('/ekstrakurikuler', data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  update: async (id: number, data: any) => {
    try {
      const response = await api.put(`/ekstrakurikuler/${id}`, data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  delete: async (id: number) => {
    try {
      const response = await api.delete(`/ekstrakurikuler/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
