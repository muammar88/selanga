import api from '@/service/api_sekolah';
import { getSafeErrorDiagnostics } from '@/utils/errorDiagnostics';

export const pengaturanUmumService = {
  // GET SETTINGS
  get: async () => {
    try {
      const response = await api.get('/pengaturan-umum');
      return response.data;
    } catch (error) {
      console.error('Gagal memuat pengaturan umum:', getSafeErrorDiagnostics(error));
      throw error;
    }
  },

  // UPDATE SETTINGS
  update: async (data: FormData) => {
    try {
      const response = await api.put('/pengaturan-umum', data, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Gagal menyimpan pengaturan umum:', getSafeErrorDiagnostics(error));
      throw error;
    }
  },
  // UPDATE META (prestasi, hero, etc.)
  updateMeta: async (meta: Record<string, any>) => {
    try {
      const response = await api.patch('/pengaturan-umum/meta', meta);
      return response.data;
    } catch (error) {
      console.error('Gagal menyimpan meta pengaturan umum:', getSafeErrorDiagnostics(error));
      throw error;
    }
  },

  // UPLOAD HERO IMAGE
  uploadHero: async (file: File) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await api.post('/pengaturan-umum/hero', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Gagal mengunggah hero pengaturan umum:', getSafeErrorDiagnostics(error));
      throw error;
    }
  },
};
