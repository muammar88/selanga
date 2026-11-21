import { Exclude, Expose, Type } from 'class-transformer';

@Exclude()
export class LaporanPresensiEntity {
  @Expose()
  id?: number;

  @Expose()
  pegawai_name!: string;

  @Expose()
  nip?: string;

  @Expose()
  pegawai_photo?: string | null;

  @Expose()
  jabatan?: string;

  @Expose()
  date!: string;

  @Expose()
  check_in_time?: string;

  @Expose()
  check_out_time?: string;

  @Expose()
  status!: string;

  @Expose()
  attendance_evaluation?: string;

  @Expose()
  evaluation_label?: string;

  @Expose()
  evaluation_reason?: string | null;
}

@Exclude()
export class SummaryLaporanPresensiEntity {
  @Expose()
  hadir!: number;

  @Expose()
  terlambat!: number;

  @Expose()
  izin!: number;

  @Expose()
  sakit!: number;

  @Expose()
  alpha!: number;

  @Expose()
  dinas_luar!: number;
}
