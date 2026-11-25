export interface JadwalAbsensiUmumSummary {
  id: number;
  name: string;
  is_active: boolean;
}

export interface JadwalAbsensiUmumEntity {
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
