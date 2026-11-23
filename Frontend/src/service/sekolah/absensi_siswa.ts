import api from '@/service/api_sekolah';

export type AbsensiSiswaHistoryCategory = 'mata_pelajaran' | 'umum';

export interface AbsensiSiswaHistoryFilters {
  category?: AbsensiSiswaHistoryCategory;
  month?: string;
  tahunAjaranId?: number | null;
}

export interface AbsensiSiswaHistorySummary {
  total_records: number;
  hadir: number;
  izin: number;
  sakit: number;
  alpha: number;
  present_percentage: number | null;
  percentage_denominator: string;
  label: string;
  explanation: string;
}

export interface AbsensiSiswaHistoryResponse {
  data: {
    list: any[];
    total: number;
    page: number;
    limit: number;
    category: AbsensiSiswaHistoryCategory;
    scope_label: string;
    month: string;
    tahun_ajaran_id: number | null;
    timezone: string;
    summary: AbsensiSiswaHistorySummary;
  };
}

export const absensiSiswaService = {
  // GET ALL
  getAll: async (
    searchQuery?: string,
    limit?: number,
    page?: number,
    filters: AbsensiSiswaHistoryFilters = {},
  ): Promise<AbsensiSiswaHistoryResponse> => {
    try {
      const response = await api.get('/absensi-siswa', {
        params: {
          search: searchQuery,
          limit,
          page,
          category: filters.category,
          month: filters.month,
          tahun_ajaran_id: filters.tahunAjaranId ?? undefined,
        },
      });
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  getGeneralHistory: async (
    searchQuery?: string,
    limit?: number,
    page?: number,
    filters: Omit<AbsensiSiswaHistoryFilters, 'category'> = {},
  ): Promise<AbsensiSiswaHistoryResponse> => {
    try {
      const response = await api.get('/absensi-siswa/riwayat-umum', {
        params: {
          search: searchQuery,
          limit,
          page,
          month: filters.month,
          tahun_ajaran_id: filters.tahunAjaranId ?? undefined,
        },
      });
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // CREATE
  create: async (data: any) => {
    try {
      const response = await api.post('/absensi-siswa', data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // DELETE
  delete: async (id: number) => {
    try {
      const response = await api.delete(`/absensi-siswa/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
