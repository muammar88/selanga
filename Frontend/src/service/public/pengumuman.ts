import api from '@/service/api_public';

export const PengumumanService = {
  getList: async (uuid: string, params: any = {}) => {
    try {
      const response = await api.get(`/public/pengumuman/${uuid}`, { params });
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  getDetail: async (uuid: string, id: string | number) => {
    try {
      const response = await api.get(`/public/pengumuman/${uuid}/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
