import api from '@/service/api_sekolah';

export const visiMisiTujuanService = {
  get: async () => {
    try {
      const response = await api.get('/visi-misi-tujuan');
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  update: async (data: any) => {
    try {
      const response = await api.put('/visi-misi-tujuan', data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
