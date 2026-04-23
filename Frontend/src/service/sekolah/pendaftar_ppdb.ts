import api from '@/service/api_sekolah';

export const pendaftarPpdbService = {
  getAll: async (
    searchQuery?: string,
    limit?: number,
    page?: number,
    params?: { ppdb_id?: number },
  ) => {
    try {
      const response = await api.get('/pendaftar-ppdb', {
        params: {
          search: searchQuery,
          limit,
          page,
          ppdb_id: params?.ppdb_id,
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
      const response = await api.patch(`/pendaftar-ppdb/${id}`, data);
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
  accept: async (id: string) => {
    try {
      const response = await api.patch(`/pendaftar-ppdb/${id}/accept`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
