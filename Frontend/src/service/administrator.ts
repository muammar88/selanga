import api from '@/service/api_administrator';

export const get_main_data = async () => {
  try {
    const response = await api.get('/administrator');
    return response.data;
  } catch (error) {
    console.error('Gagal mengambil data: ', error);
    throw error;
  }
};
