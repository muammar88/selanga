import {
  PresensiSiswa as PrismaPresensiSiswa,
  StatusPresensiSiswa,
} from '@prisma/client';
import { Exclude } from 'class-transformer';

export class AbsensiSiswaEntity implements PrismaPresensiSiswa {
  id: number;
  siswa_id: number;
  subject_schedule_id: number;
  presensi_date: Date;
  status: StatusPresensiSiswa;
  note: string | null;
  scanned_at: Date | null;
  recorded_by_pegawai_id: number | null;
  recordedByPegawai?: { id: number; name: string | null } | null;

  @Exclude()
  sekolah_id: number;

  created_at: Date;

  @Exclude()
  updated_at: Date;

  constructor(partial: Partial<AbsensiSiswaEntity>) {
    Object.assign(this, partial);
  }
}
