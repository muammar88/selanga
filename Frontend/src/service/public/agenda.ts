import api from '@/service/api_public';

export const AgendaService = {
  getList: async (uuid: string, params: any = {}) => {
    try {
      const response = await api.get(`/public/agenda/${uuid}`, { params });
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
