import api from '@/service/api_administrator';

export const getMe = async () => {
  try {
    const response = await api.get('/update-profile/admin/me');
    return response.data;
  } catch (error) {
    console.error('Gagal mengambil data profil admin:', error);
    throw error;
  }
};

export const update = async (data: any) => {
  try {
    const response = await api.put('/update-profile/admin', data);
    return response.data;
  } catch (error) {
    console.error('Gagal update profile admin:', error);
    throw error;
  }
};
