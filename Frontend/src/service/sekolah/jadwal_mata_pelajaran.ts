import api from '@/service/api_sekolah';

export const jadwalMataPelajaranService = {
  // GET ALL
  getAll: async (searchQuery?: string, limit?: number, page?: number) => {
    try {
      const response = await api.get(`/jadwal-mata-pelajaran`, {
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

  // // GET BY ID
  // getById: async (id: string) => {
  //   try {
  //     const response = await api.get(`/mata-pelajaran/${id}`);
  //     return response.data;
  //   } catch (error) {
  //     console.error(error);
  //     throw error;
  //   }
  // },

  // // CREATE
  // create: async (data: any) => {
  //   try {
  //     const response = await api.post(`/mata-pelajaran`, data);
  //     return response.data;
  //   } catch (error) {
  //     console.error(error);
  //     throw error;
  //   }
  // },

  // // UPDATE
  // update: async (id: string, data: any) => {
  //   try {
  //     const response = await api.put(`/mata-pelajaran/${id}`, data);
  //     return response.data;
  //   } catch (error) {
  //     console.error(error);
  //     throw error;
  //   }
  // },

  // DELETE
  delete: async (id: string) => {
    try {
      const response = await api.delete(`/jadwal-mata-pelajaran/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
