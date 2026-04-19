import api from '@/service/api_sekolah';

export const biayaSppService = {
  // GET ALL (with Pagination)
  getAll: async (limit?: number, page?: number) => {
    try {
      const response = await api.get(`/spp-fee`, {
        params: {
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

  // GET BY ID
  getById: async (id: string | number) => {
    try {
      const response = await api.get(`/spp-fee/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // CREATE
  create: async (data: { level: number; amount: number }) => {
    try {
      const response = await api.post(`/spp-fee`, data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // UPDATE
  update: async (id: string | number, data: { amount: number }) => {
    try {
      const response = await api.put(`/spp-fee/${id}`, data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // DELETE
  delete: async (id: string | number) => {
    try {
      const response = await api.delete(`/spp-fee/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
