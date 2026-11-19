import {
  $Enums,
  AttendanceEvaluation,
  JabatanSekolah,
  Permit,
  Presensi,
  Pegawai as PrismaPegawai,
} from '@prisma/client';
import { Exclude } from 'class-transformer';

export class Ringkasan {
  total_pegawai: number;
  total_pegawai_belum_absensi: number;
  total_pegawai_izin: number;
  total_pegawai_terlambat: number;
  total_siswa: number;
  total_siswa_nunggak_spp: number;
  total_pendaftar_ppdb: number;
}

export class HistoryPegawaiAbsensiTodayEntity implements PrismaPegawai {
  id: number;
  name: string | null;
  nip: string | null;
  photo: string | null;
  gender: $Enums.Gender;
  status_pegawai: $Enums.StatusPegawai;
  status_izin: string | null;
  status_presensi: string;
  attendance_evaluation: AttendanceEvaluation | null;
  evaluation_label: string | null;
  evaluation_reason: string | null;
  jabatan: string | null;

  @Exclude()
  status_aktif: $Enums.StatusAktif;

  @Exclude()
  uuid: string;

  @Exclude()
  sekolah_id: number;

  @Exclude()
  jabatan_id: number;

  @Exclude()
  refresh_token: string | null;

  @Exclude()
  username: string;

  @Exclude()
  password: string;

  @Exclude()
  created_at: Date;

  @Exclude()
  updated_at: Date;

  @Exclude()
  presensi: Presensi[];
  @Exclude()
  permit: Permit[];
  @Exclude()
  jabatanSekolah: JabatanSekolah | null;
}
