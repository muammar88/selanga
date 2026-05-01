import api from '@/service/api_sekolah';

export const ringkasanPembayaranSppService = {
  getStats: async () => {
    try {
      const response = await api.get(`/ringkasan-pembayaran-spp/stats`);
      return response.data;
    } catch (error) {
      console.error('Error fetching SPP stats:', error);
      throw error;
    }
  },

  getStudentRecap: async (search?: string, cursor?: number | null, limit: number = 10) => {
    try {
      const params: any = { search, limit };
      if (cursor) params.cursor = cursor;
      const response = await api.get(`/ringkasan-pembayaran-spp/siswa`, { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching student recap:', error);
      throw error;
    }
  },

  getIncomeReport: async (start_date?: string, end_date?: string) => {
    try {
      const params: any = { start_date, end_date };
      const response = await api.get(`/ringkasan-pembayaran-spp/laporan-pendapatan`, { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching income report:', error);
      throw error;
    }
  },
};
