import api from '@/service/api_sekolah';

export interface JenisAbsensiUmum {
  id: number;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface JenisAbsensiUmumList {
  list: JenisAbsensiUmum[];
  total: number;
}

export interface JenisAbsensiUmumCreatePayload {
  name: string;
  description?: string | null;
  is_active?: boolean;
}

export interface JenisAbsensiUmumUpdatePayload {
  name: string;
  description: string | null;
  is_active: boolean;
}

export interface ApiResponse<T> {
  message: string;
  data: T;
}

export const jenisAbsensiUmumService = {
  getAll: async (
    search?: string,
    limit = 10,
    page = 1,
    is_active?: boolean,
  ): Promise<ApiResponse<JenisAbsensiUmumList>> => {
    const response = await api.get<ApiResponse<JenisAbsensiUmumList>>('/jenis-absensi-umum', {
      params: {
        search,
        limit,
        page,
        ...(is_active !== undefined ? { is_active } : {}),
      },
    });
    return response.data;
  },

  getById: async (id: number): Promise<ApiResponse<JenisAbsensiUmum>> => {
    const response = await api.get<ApiResponse<JenisAbsensiUmum>>(`/jenis-absensi-umum/${id}`);
    return response.data;
  },

  create: async (data: JenisAbsensiUmumCreatePayload): Promise<ApiResponse<JenisAbsensiUmum>> => {
    const response = await api.post<ApiResponse<JenisAbsensiUmum>>('/jenis-absensi-umum', data);
    return response.data;
  },

  update: async (
    id: number,
    data: JenisAbsensiUmumUpdatePayload,
  ): Promise<ApiResponse<JenisAbsensiUmum>> => {
    const response = await api.put<ApiResponse<JenisAbsensiUmum>>(
      `/jenis-absensi-umum/${id}`,
      data,
    );
    return response.data;
  },

  delete: async (id: number): Promise<{ message: string }> => {
    const response = await api.delete<{ message: string }>(`/jenis-absensi-umum/${id}`);
    return response.data;
  },
};
