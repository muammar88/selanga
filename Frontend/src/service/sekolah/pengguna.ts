import api from '@/service/api_sekolah';

export const penggunaService = {
  // GET ALL
  getAll: async (searchQuery?: string, limit?: number, page?: number) => {
    try {
      const response = await api.get(`/pengguna`, {
        params: { search: searchQuery, limit, page },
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
      const response = await api.get(`/pengguna/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // CREATE
  create: async (data: any) => {
    try {
      const response = await api.post(`/pengguna`, data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // UPDATE
  update: async (id: string | number, data: any) => {
    try {
      const response = await api.put(`/pengguna/${id}`, data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // DELETE
  delete: async (id: string | number) => {
    try {
      const response = await api.delete(`/pengguna/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
