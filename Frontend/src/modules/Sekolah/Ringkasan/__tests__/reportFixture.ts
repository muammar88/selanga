import type { EmployeeAttendanceReport } from '../employeeAttendanceReport';

export function reportFixture(jenis: 'rekap' | 'riwayat' = 'rekap'): EmployeeAttendanceReport {
  const counts = {
    hadir: 1,
    izin: 0,
    dinas_luar: 0,
    sakit: 0,
    cuti_hamil: 0,
    tk: 0,
    total_hari: 1,
    hari_wajib_belum_dapat_ditentukan: 0,
  };
  return {
    jenis,
    periode: {
      tanggal_mulai: '2026-11-01',
      tanggal_selesai: '2026-11-25',
      tanggal_mulai_label: '1 November 2026',
      tanggal_selesai_label: '25 November 2026',
    },
    tanggal_cetak_label: '25 November 2026',
    timezone: 'Asia/Jakarta',
    sekolah: {
      nama: 'Sekolah Uji',
      alamat: 'Jl. Pendidikan',
      kabupaten_kota: 'Aceh Barat Daya',
      logo: null,
      website: null,
      email: null,
      kepala_sekolah: { nama: 'Kepala Sekolah Uji', nip: '12345', jabatan: 'Kepala Sekolah' },
    },
    filter: { pegawai: null, status_label: 'Semua status' },
    employees: [
      { id: 8, nama: 'Guru Uji', nip: '98765', jabatan: 'Guru', status_pegawai: 'PNS', ...counts },
    ],
    items: [
      {
        employee_id: 8,
        nama: 'Guru Uji',
        nip: '98765',
        jabatan: 'Guru',
        status_pegawai: 'PNS',
        tanggal_label: '25 November 2026',
        check_in: '07:00',
        check_out: null,
        status_label: 'Hadir',
        keterangan: 'Tepat waktu',
      },
    ],
    summary: { ...counts, total_records: 1 },
    catatan: ['Total Hari hanya menghitung kewajiban hadir yang diketahui.'],
  };
}
