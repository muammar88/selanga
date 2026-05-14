import api from '@/service/api_public';

export const BeritaService = {
  getList: async (uuid: string, params: any = {}) => {
    try {
      const response = await api.get(`/public/berita/${uuid}`, { params });
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  getDetail: async (uuid: string, slug: string) => {
    try {
      const response = await api.get(`/public/berita/${uuid}/${slug}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
