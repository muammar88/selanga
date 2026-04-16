import api from '@/service/api_sekolah';

export const ringkasanService = {
  getStats: async () => {
    try {
      const response = await api.get(`/ringkasan/stats`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  getHistoryPegawaiAbsensiToday: async (search?: string, page?: number, limit?: number) => {
    try {
      const response = await api.get(`/ringkasan/riwayat-presensi-today`, {
        params: {
          search,
          page,
          limit,
        },
      });
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
