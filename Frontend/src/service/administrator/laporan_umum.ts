import api from '@/service/api_administrator';

export const get_laporan_umum = async (uuid: string, start_date?: string, end_date?: string) => {
  try {
    const params: any = {};
    if (start_date) params.start_date = start_date;
    if (end_date) params.end_date = end_date;

    const response = await api.get(
      `/administrator/sekolah/${uuid}/laporan-umum`,
      { params },
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};
