import api from '@/service/api_administrator';

export const update = async (id: number, data: any) => {
  try {
    const response = await api.put(`/update-profile/${id}`, data);
    console.log('Data yang dikirim ke backend:', data);
    console.log('Response dari backend:', response.data);
    return response.data;
  } catch (error) {
    console.error('Gagal update profile:', error);
    throw error;
  }
};
