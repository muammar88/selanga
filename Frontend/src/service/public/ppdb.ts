import api from '@/service/api_public';

export const PpdbService = {
  getLanding: async (uuid: string) => {
    const response = await api.get(`/sekolah/${uuid}/public/ppdb/landing`);
    return response.data;
  },

  register: async (uuid: string, payload: FormData) => {
    const response = await api.post(`/sekolah/${uuid}/public/ppdb/register`, payload, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  checkStatus: async (
    uuid: string,
    payload: { sekolah_id: number; ppdb_id: number; nem: string },
  ) => {
    const response = await api.post(`/sekolah/${uuid}/public/ppdb/check-status`, payload);
    return response.data;
  },
};
