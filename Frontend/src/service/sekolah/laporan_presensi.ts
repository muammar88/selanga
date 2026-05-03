import api from '@/service/api_sekolah';

export const get_laporan_presensi = async (params?: any) => {
  const response = await api.get(`/laporan-presensi`, { params });
  return response.data;
};

export const get_laporan_presensi_pegawai = async () => {
  const response = await api.get(`/laporan-presensi/pegawai`);
  return response.data;
};
