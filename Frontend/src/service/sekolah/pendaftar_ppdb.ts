import api from '@/service/api_sekolah';

export const pendaftarPpdbService = {
  getAll: async (searchQuery?: string, limit?: number, page?: number) => {
    try {
      const response = await api.get('/pendaftar-ppdb', {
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
  getById: async (id: string) => {
    try {
      const response = await api.get(`/pendaftar-ppdb/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  // getJabatanSekolahOptions: async () => {
  //   try {
  //     const response = await api.get('/jabatan/options');
  //     return response.data;
  //   } catch (error) {
  //     console.error(error);
  //     throw error;
  //   }
  // },
  create: async (data: any) => {
    try {
      const response = await api.post('/pendaftar-ppdb', data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  update: async (id: string, data: any) => {
    try {
      const response = await api.put(`/pendaftar-ppdb/${id}`, data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  delete: async (id: string) => {
    try {
      const response = await api.delete(`/pendaftar-ppdb/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
