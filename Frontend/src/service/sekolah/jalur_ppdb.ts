import api from '@/service/api_sekolah';

export const jalurPpdbService = {
  getAll: async (search?: string, limit?: number, page?: number) => {
    try {
      const response = await api.get('/jalur-ppdb', {
        params: { search, limit, page },
      });
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  create: async (data: any) => {
    try {
      const response = await api.post('/jalur-ppdb', data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  update: async (id: number, data: any) => {
    try {
      const response = await api.put(`/jalur-ppdb/${id}`, data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  updateSyarat: async (id: number, descriptions: string[]) => {
    try {
      const response = await api.put(`/jalur-ppdb/${id}/syarat`, { descriptions });
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  updateJadwal: async (id: number, jadwal: any[]) => {
    try {
      const response = await api.put(`/jalur-ppdb/${id}/jadwal`, { jadwal });
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  delete: async (id: number) => {
    try {
      const response = await api.delete(`/jalur-ppdb/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
