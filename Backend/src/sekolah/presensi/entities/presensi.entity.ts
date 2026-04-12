import { Presensi as PrismaPresensi } from '@prisma/client';
import { Exclude } from 'class-transformer';

export class PresensiEntity implements PrismaPresensi {
  id: number;

  @Exclude()
  sekolah_id: number;

  @Exclude()
  pegawai_id: number;

  check_in_time: Date | null;
  check_in_latitude: number | null;
  check_in_longitude: number | null;

  check_out_time: Date | null;
  check_out_latitude: number | null;
  check_out_longitude: number | null;

  presensi_date: Date;
  ip: string | null;

  @Exclude()
  created_at: Date;

  @Exclude()
  updated_at: Date;
}
