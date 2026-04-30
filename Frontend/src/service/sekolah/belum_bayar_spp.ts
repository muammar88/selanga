import api from '@/service/api_sekolah';

export const belumBayarSppService = {
  getAll: async (search?: string, cursor?: number | null, limit: number = 10, siswa_id?: number) => {
    try {
      const params: any = { search, limit };
      if (cursor) params.cursor = cursor;
      if (siswa_id) params.siswa_id = siswa_id;
      const response = await api.get(`/belum-bayar-spp`, { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching unpaid SPP history:', error);
      throw error;
    }
  },

  processPayment: async (payload: {
    siswa_id: number;
    spp_siswa_ids: number[];
    payer_name: string;
    amount_paid: number;
    payment_method: string;
    note?: string;
  }) => {
    try {
      const response = await api.post(`/belum-bayar-spp/payment`, payload);
      return response.data;
    } catch (error) {
      console.error('Error processing payment:', error);
      throw error;
    }
  },
};
