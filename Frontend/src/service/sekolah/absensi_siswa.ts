import api from '@/service/api_sekolah';

export const absensiSiswaService = {
  // GET ALL
  getAll: async (searchQuery?: string, limit?: number, page?: number) => {
    try {
      const response = await api.get('/absensi-siswa', {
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

  // CREATE
  create: async (data: any) => {
    try {
      const response = await api.post('/absensi-siswa', data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // DELETE
  delete: async (id: number) => {
    try {
      const response = await api.delete(`/absensi-siswa/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
