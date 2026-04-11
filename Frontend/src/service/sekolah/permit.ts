import api from '@/service/api_sekolah';

export const permitService = {
  getAll: async (searchQuery?: string, limit?: number, page?: number) => {
    try {
      const response = await api.get('/permit', {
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
  getData: async () => {
    try {
      const response = await api.get(`/permit/get_data_pegawai`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  create: async (data: any) => {
    try {
      const response = await api.post('/permit', data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  // update: async (id: string, data: any) => {
  //   try {
  //     const response = await api.put(`/pegawai/${id}`, data);
  //     return response.data;
  //   } catch (error) {
  //     console.error(error);
  //     throw error;
  //   }
  // },
  delete: async (id: string) => {
    try {
      const response = await api.delete(`/permit/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
