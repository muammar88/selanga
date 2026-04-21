import api from '@/service/api_sekolah';

export const tahunAjaranService = {
  getAll: async (dateStart?: string, dateEnd?: string, limit?: number, page?: number) => {
    try {
      const response = await api.get('/tahun-ajaran', {
        params: {
          date_start: dateStart,
          date_end: dateEnd,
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
  getAllOption: async () => {
    try {
      const response = await api.get('/tahun-ajaran/options');
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  // getData: async () => {
  //   try {
  //     const response = await api.get(`/presensi/get_data_pegawai`);
  //     return response.data;
  //   } catch (error) {
  //     console.error(error);
  //     throw error;
  //   }
  // },
  // create: async (data: any) => {
  //   try {
  //     const response = await api.post('/presensi', data);
  //     return response.data;
  //   } catch (error) {
  //     console.error(error);
  //     throw error;
  //   }
  // },
  // update: async (id: string, data: any) => {
  //   try {
  //     const response = await api.put(`/pegawai/${id}`, data);
  //     return response.data;
  //   } catch (error) {
  //     console.error(error);
  //     throw error;
  //   }
  // },
  // delete: async (id: string) => {
  //   try {
  //     const response = await api.delete(`/presensi/${id}`);
  //     return response.data;
  //   } catch (error) {
  //     console.error(error);
  //     throw error;
  //   }
  // },
};
