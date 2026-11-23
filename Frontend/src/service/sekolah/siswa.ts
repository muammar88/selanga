import api from '@/service/api_sekolah';

export const siswaService = {
  // GET ALL
  getAll: async (searchQuery?: string, limit?: number, page?: number) => {
    try {
      const response = await api.get('/siswa', {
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
  getById: async (id: string | number) => {
    try {
      const response = await api.get(`/siswa/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  getQr: async (id: string | number) => {
    try {
      const response = await api.get(`/siswa/${id}/qr`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // CREATE
  create: async (data: any) => {
    try {
      const response = await api.post('/siswa', data, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // UPDATE
  update: async (id: string | number, data: any) => {
    try {
      const response = await api.put(`/siswa/${id}`, data, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // DELETE
  delete: async (id: string | number) => {
    try {
      const response = await api.delete(`/siswa/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // PROMOTE
  promote: async (id: string | number, data: { level: number; kelas_id?: number }) => {
    try {
      const response = await api.put(`/siswa/${id}/promote`, data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // OPTIONS
  getOptions: async () => {
    try {
      const response = await api.get('/siswa/options');
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
