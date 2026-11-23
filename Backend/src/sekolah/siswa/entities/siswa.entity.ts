import { $Enums, Siswa as PrismaSiswa } from '@prisma/client';
import { Exclude } from 'class-transformer';

export class SiswaEntity implements PrismaSiswa {
  id: number;
  uuid: string;

  @Exclude()
  sekolah_id: number;

  parent_id: number;

  kelas_id: number | null;

  name: string;
  nis: string | null;

  @Exclude()
  qr_token: string | null;

  photo: string | null;
  gender: $Enums.Gender;
  birth_place: string | null;
  birth_date: Date | null;
  address: string | null;
  level: number;
  status: $Enums.StatusSiswa;

  @Exclude()
  tahun_ajaran_id: number;

  @Exclude()
  spp_id: number | null;

  @Exclude()
  created_at: Date;

  @Exclude()
  updated_at: Date;
}
