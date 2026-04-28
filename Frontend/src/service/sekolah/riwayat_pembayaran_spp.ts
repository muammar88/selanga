import api from '@/service/api_sekolah';

export const riwayatPembayaranSppService = {
  getAll: async (search?: string, cursor?: number | null, limit: number = 10) => {
    try {
      const params: any = { search, limit };
      if (cursor) params.cursor = cursor;
      const response = await api.get(`/riwayat-pembayaran-spp`, { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching all SPP history:', error);
      throw error;
    }
  },

};
