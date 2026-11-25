import api from '@/service/api_sekolah';

export interface JadwalAbsensiUmumSummary {
  id: number;
  name: string;
  is_active: boolean;
}

export interface JadwalAbsensiUmum {
  id: number;
  jenis_absensi_umum_id: number;
  days_of_week: number[];
  name: string;
  start_time: string;
  tolerance_minutes: number;
  end_time: string;
  is_active: boolean;
  jenis_absensi_umum: JadwalAbsensiUmumSummary;
  created_at: string;
  updated_at: string;
}

export interface JadwalAbsensiUmumList {
  list: JadwalAbsensiUmum[];
  total: number;
}

export interface JadwalAbsensiUmumCreatePayload {
  jenis_absensi_umum_id: number;
  days_of_week: number[];
  name: string;
  start_time: string;
  tolerance_minutes?: number;
  end_time: string;
  is_active?: boolean;
}

export interface JadwalAbsensiUmumUpdatePayload {
  jenis_absensi_umum_id: number;
  days_of_week: number[];
  name: string;
  start_time: string;
  tolerance_minutes: number;
  end_time: string;
  is_active: boolean;
}

export interface JadwalAbsensiUmumQuery {
  search?: string;
  page?: number;
  limit?: number;
  day_of_week?: number;
  jenis_absensi_umum_id?: number;
  is_active?: boolean;
}

export interface ApiResponse<T> {
  message: string;
  data: T;
}

export const jadwalAbsensiUmumService = {
  getAll: async (
    query: JadwalAbsensiUmumQuery = {},
  ): Promise<ApiResponse<JadwalAbsensiUmumList>> => {
    const response = await api.get<ApiResponse<JadwalAbsensiUmumList>>('/jadwal-absensi-umum', {
      params: query,
    });
    return response.data;
  },

  getById: async (id: number): Promise<ApiResponse<JadwalAbsensiUmum>> => {
    const response = await api.get<ApiResponse<JadwalAbsensiUmum>>(`/jadwal-absensi-umum/${id}`);
    return response.data;
  },

  create: async (data: JadwalAbsensiUmumCreatePayload): Promise<ApiResponse<JadwalAbsensiUmum>> => {
    const response = await api.post<ApiResponse<JadwalAbsensiUmum>>('/jadwal-absensi-umum', data);
    return response.data;
  },

  update: async (
    id: number,
    data: JadwalAbsensiUmumUpdatePayload,
  ): Promise<ApiResponse<JadwalAbsensiUmum>> => {
    const response = await api.put<ApiResponse<JadwalAbsensiUmum>>(
      `/jadwal-absensi-umum/${id}`,
      data,
    );
    return response.data;
  },

  delete: async (id: number): Promise<{ message: string }> => {
    const response = await api.delete<{ message: string }>(`/jadwal-absensi-umum/${id}`);
    return response.data;
  },
};
