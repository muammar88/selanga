import api from '@/service/api_sekolah';

export const daftarRuanganService = {
  // GET ALL
  getAll: async ( searchQuery?: string, limit?: number, page?: number) => {
    try {
      const response = await api.get(`/daftar-ruangan`, 
        {
          params: {
            search: searchQuery,
            limit,
            page,
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // GET BY ID
  getById: async ( id: string | number) => {
    try {
      const response = await api.get(`/daftar-ruangan/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // CREATE
  create: async ( data: any) => {
    try {
      const response = await api.post(
        `/daftar-ruangan`,
        data
      );
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // UPDATE
  update: async ( id: string | number, data: any) => {
    try {
      const response = await api.put(
        `/daftar-ruangan/${id}`,
        data
      );
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  getOptions: async () => {
    try {
      const response = await api.get('/daftar-ruangan/options');
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // DELETE
  delete: async ( id: string | number) => {
    try {
      const response = await api.delete(
        `/daftar-ruangan/${id}`
      );
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
