import api from '@/service/api_sekolah';

export type JadwalHari =
  | 'senin'
  | 'selasa'
  | 'rabu'
  | 'kamis'
  | 'jumat'
  | 'sabtu'
  | 'minggu';

export type JadwalMataPelajaranFilters = {
  tahun_ajaran_id?: number;
  kelas_id?: number;
  day?: JadwalHari;
  pegawai_id?: number;
  belum_tahun_ajaran?: boolean;
};

export type JadwalDaySummaryClass = {
  id: number;
  name: string | null;
  level: number | null;
};

export type JadwalDaySummaryCount = {
  kelas_id: number;
  day: JadwalHari;
  count: number;
};

export type JadwalDaySummary = {
  tahun_ajaran_id: number;
  classes: JadwalDaySummaryClass[];
  counts: JadwalDaySummaryCount[];
};

export const jadwalMataPelajaranService = {
  // GET ALL
  getAll: async (
    searchQuery?: string,
    limit?: number,
    page?: number,
    filters: JadwalMataPelajaranFilters = {},
  ) => {
    try {
      const response = await api.get(`/jadwal-mata-pelajaran`, {
        params: {
          search: searchQuery,
          limit,
          page,
          ...filters,
        },
      });
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // GET BY ID
  getById: async (id: string) => {
    try {
      const response = await api.get(`/jadwal-mata-pelajaran/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  getAttendanceOptions: async (kelas_id: number, tanggal: string) => {
    try {
      const response = await api.get('/jadwal-mata-pelajaran/opsi-absensi', {
        params: { kelas_id, tanggal },
      });
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  getDaySummary: async (tahun_ajaran_id: number) => {
    try {
      const response = await api.get('/jadwal-mata-pelajaran/rekap-hari', {
        params: { tahun_ajaran_id },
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
      const response = await api.post(`/jadwal-mata-pelajaran`, data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // UPDATE
  update: async (id: string, data: any) => {
    try {
      const response = await api.put(`/jadwal-mata-pelajaran/${id}`, data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  assignAcademicYear: async (id: string, tahun_ajaran_id: number) => {
    try {
      const response = await api.put(`/jadwal-mata-pelajaran/${id}/tahun-ajaran`, {
        tahun_ajaran_id,
      });
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // DELETE
  delete: async (id: string) => {
    try {
      const response = await api.delete(`/jadwal-mata-pelajaran/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
