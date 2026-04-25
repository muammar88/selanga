import api from '@/service/api_sekolah';

export const orangTuaWaliService = {
  // GET ALL
  getAll: async (searchQuery?: string, limit?: number, page?: number) => {
    try {
      const response = await api.get(`/orang-tua-wali`, {
        params: {
          search: searchQuery,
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
  getById: async (id: string) => {
    try {
      const response = await api.get(`/orang-tua-wali/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // CREATE
  create: async (data: any) => {
    try {
      const response = await api.post(`/orang-tua-wali`, data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // UPDATE
  update: async (id: string, data: any) => {
    try {
      const response = await api.patch(`/orang-tua-wali/${id}`, data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // DELETE
  delete: async (id: string) => {
    try {
      const response = await api.delete(`/orang-tua-wali/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // OPTIONS
  getOptions: async () => {
    try {
      const response = await api.get(`/orang-tua-wali/options`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
