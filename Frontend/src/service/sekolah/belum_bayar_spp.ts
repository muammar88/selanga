import api from '@/service/api_sekolah';

export const belumBayarSppService = {
  getAll: async (search?: string, cursor?: number | null, limit: number = 10) => {
    try {
      const params: any = { search, limit };
      if (cursor) params.cursor = cursor;
      const response = await api.get(`/belum-bayar-spp`, { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching unpaid SPP history:', error);
      throw error;
    }
  },
};
