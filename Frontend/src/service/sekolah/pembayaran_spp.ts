import api from '@/service/api_sekolah';

export const pembayaranSppService = {
  getTodayTransactions: async (search?: string) => {
    try {
      const params: any = { search };
      const response = await api.get(`/pembayaran-spp/hari-ini`, { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching today transactions:', error);
      throw error;
    }
  },

  getTagihanSiswa: async (siswa_id: number) => {
    try {
      const response = await api.get(`/pembayaran-spp/tagihan-siswa/${siswa_id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching student unpaid bills:', error);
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
      const response = await api.post(`/pembayaran-spp/payment`, payload);
      return response.data;
    } catch (error) {
      console.error('Error processing payment:', error);
      throw error;
    }
  },

  getDetailTransaction: async (id: number) => {
    try {
      const response = await api.get(`/pembayaran-spp/detail/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching transaction detail:', error);
      throw error;
    }
  },
};
