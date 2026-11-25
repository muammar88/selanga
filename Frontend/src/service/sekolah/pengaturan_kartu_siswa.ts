import api from '@/service/api_sekolah';
import { getSafeErrorDiagnostics } from '@/utils/errorDiagnostics';

export const pengaturanKartuSiswaService = {
  get: async () => {
    try {
      const response = await api.get('/pengaturan-kartu-siswa');
      return response.data;
    } catch (error) {
      console.error('Gagal memuat pengaturan kartu siswa:', getSafeErrorDiagnostics(error));
      throw error;
    }
  },

  update: async (payload: FormData) => {
    try {
      const response = await api.put('/pengaturan-kartu-siswa', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    } catch (error) {
      console.error('Gagal menyimpan pengaturan kartu siswa:', getSafeErrorDiagnostics(error));
      throw error;
    }
  },

  reset: async () => {
    try {
      const response = await api.post('/pengaturan-kartu-siswa/reset');
      return response.data;
    } catch (error) {
      console.error('Gagal mereset pengaturan kartu siswa:', getSafeErrorDiagnostics(error));
      throw error;
    }
  },

  getAsset: async (asset: string) => {
    try {
      const response = await api.get(`/pengaturan-kartu-siswa/assets/${asset}`, {
        responseType: 'blob',
      });
      return response.data as Blob;
    } catch (error) {
      console.error('Gagal memuat aset kartu siswa:', getSafeErrorDiagnostics(error));
      throw error;
    }
  },
};
