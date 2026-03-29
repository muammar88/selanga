import api from '@/service/api_sekolah';

export const get_main_data = async () => {
  try {
    const response = await api.get(`/dashboard`);
    return response.data;
  } catch (error) {
    console.error('Gagal mengambil data: ', error);
    throw error;
  }
};
