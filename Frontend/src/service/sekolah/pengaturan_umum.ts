import api from '@/service/api_sekolah';

export const pengaturanUmumService = {
  // GET SETTINGS
  get: async () => {
    try {
      const response = await api.get('/pengaturan-umum');
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // UPDATE SETTINGS
  update: async (data: any) => {
    try {
      const response = await api.put('/pengaturan-umum', data, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
