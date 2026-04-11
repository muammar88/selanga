import api from '@/service/api_sekolah';

export const getJabatanOptions = async () => {
  try {
    const response = await api.get('/jabatan/options');
    return response.data;
  } catch (error) {
    console.error('Gagal mengambil data jabatan:', error);
    throw error;
  }
};

export const getMe = async () => {
  try {
    const response = await api.get('/update-profile/sekolah/me');
    return response.data;
  } catch (error) {
    console.error('Gagal mengambil data profil:', error);
    throw error;
  }
};

export const update = async (data: any, type: 'sekolah' | 'pegawai' = 'pegawai') => {
  try {
    const response = await api.put(`/update-profile/${type}`, data);
    return response.data;
  } catch (error) {
    console.error(`Gagal update profile ${type}:`, error);
    throw error;
  }
};
