import api from '@/service/api_sekolah';

export const pendaftarPpdbLulusService = {
  getAll: async (
    searchQuery?: string,
    limit?: number,
    page?: number,
    params?: { ppdb_id?: number },
  ) => {
    try {
      const response = await api.get('/pendaftar-ppdb-lulus', {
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
  unpass: async (id: string) => {
    try {
      const response = await api.patch(`/pendaftar-ppdb-lulus/${id}/unpass`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  migrate: async (id: string) => {
    try {
      const response = await api.post(`/pendaftar-ppdb-lulus/${id}/migrate`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  delete: async (id: string) => {
    try {
      const response = await api.delete(`/pendaftar-ppdb-lulus/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
