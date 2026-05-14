import api from '@/service/api_public';

export const LandingService = {
  getLandingData: async (uuid: string) => {
    try {
      const response = await api.get(`/public/landing/${uuid}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
