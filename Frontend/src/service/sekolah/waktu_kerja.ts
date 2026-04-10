import api from '@/service/api_sekolah';

export const waktuKerjaService = {
  // GET ALL
  getAll: async () => {
    try {
      const response = await api.get('/waktu-kerja');
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // GET BY ID
  getById: async (id: string | number) => {
    try {
      const response = await api.get(`/waktu-kerja/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // CREATE
  create: async (data: any) => {
    try {
      const response = await api.post(`/waktu-kerja`, data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // UPDATE
  update: async (id: string | number, data: any) => {
    try {
      const response = await api.put(`/waktu-kerja/${id}`, data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // DELETE
  delete: async (id: string | number) => {
    try {
      const response = await api.delete(`/waktu-kerja/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // GET HARI OPTIONS
  getHariOptions: async () => {
    try {
      const response = await api.get(`/waktu-kerja/hari-options`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
