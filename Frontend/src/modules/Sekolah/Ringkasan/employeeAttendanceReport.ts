import api from '@/service/api_sekolah';

export type EmployeeReportType = 'rekap' | 'riwayat';
export const attendanceStatuses = [
  ['semua', 'Semua status'],
  ['hadir', 'Hadir'],
  ['izin', 'Izin'],
  ['dinas_luar', 'Dinas Luar'],
  ['sakit', 'Sakit'],
  ['cuti_hamil', 'Cuti Hamil'],
  ['tk', 'Tanpa Keterangan'],
] as const;

export interface EmployeeReportFilter {
  jenis: EmployeeReportType;
  tanggal_mulai: string;
  tanggal_selesai: string;
  pegawai_id?: number;
  status: string;
}

export interface AttendanceCounts {
  hadir: number;
  izin: number;
  dinas_luar: number;
  sakit: number;
  cuti_hamil: number;
  tk: number;
  total_hari: number;
  hari_wajib_belum_dapat_ditentukan: number;
}

export interface EmployeeAttendanceReport {
  jenis: EmployeeReportType;
  periode: {
    tanggal_mulai: string;
    tanggal_selesai: string;
    tanggal_mulai_label: string;
    tanggal_selesai_label: string;
  };
  tanggal_cetak_label: string;
  timezone: string;
  sekolah: {
    nama: string | null;
    alamat: string | null;
    kabupaten_kota: string | null;
    logo: string | null;
    website: string | null;
    email: string | null;
    kepala_sekolah: { nama: string | null; nip: string | null; jabatan: string | null } | null;
  };
  filter: { pegawai: { nama: string | null } | null; status_label: string };
  employees: Array<
    AttendanceCounts & {
      id: number;
      nama: string | null;
      nip: string | null;
      jabatan: string | null;
      status_pegawai: string;
    }
  >;
  items: Array<{
    employee_id: number;
    nama: string | null;
    nip: string | null;
    jabatan: string | null;
    status_pegawai: string;
    tanggal_label: string;
    check_in: string | null;
    check_out: string | null;
    status_label: string;
    keterangan: string;
  }>;
  summary: AttendanceCounts & { total_records: number };
  catatan: string[];
}

export const employeeAttendanceReportService = {
  async options() {
    const { data } = await api.get('/ringkasan/absensi-pegawai/pegawai');
    return data.data as {
      school: { name: string | null; timezone: string; today: string };
      employees: Array<{ id: number; name: string | null; nip: string | null }>;
    };
  },
  async get(filter: EmployeeReportFilter) {
    const { data } = await api.get('/ringkasan/absensi-pegawai', { params: filter });
    return data.data as EmployeeAttendanceReport;
  },
};

export function validateReportDates(start: string, end: string, today: string): string {
  const valid = (date: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(`${date}T00:00:00Z`)) &&
    new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;
  if (!valid(start) || !valid(end)) return 'Isi tanggal mulai dan selesai yang valid.';
  if (start > end) return 'Tanggal mulai tidak boleh melewati tanggal selesai.';
  if (end > today) return 'Tanggal selesai tidak boleh melewati hari ini menurut waktu sekolah.';
  if ((Date.parse(end) - Date.parse(start)) / 86400000 >= 366)
    return 'Rentang laporan maksimal 366 hari.';
  return '';
}
