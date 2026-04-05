import {
  $Enums,
  JabatanSekolah as PrismaJabatanSekolah,
  Pegawai as PrismaPegawai,
} from '@prisma/client';
import { Exclude } from 'class-transformer';

export class PegawaiEntity implements PrismaPegawai {
  id: number;
  uuid: string;
  refresh_token: string | null;

  @Exclude()
  sekolah_id: number;

  name: string;
  nip: string | null;
  jabatan_id: number;
  gender: $Enums.Gender;
  status_pegawai: $Enums.StatusPegawai;
  status_aktif: $Enums.StatusAktif;
  refresh_token: string | null;

  username: string;

  @Exclude()
  password: string;

  @Exclude()
  created_at: Date;

  @Exclude()
  updated_at: Date;
}

export class JabatanSekolahEntity implements PrismaJabatanSekolah {
  id: number;
  name: string | null;

  @Exclude()
  sekolah_id: number;

  @Exclude()
  created_at: Date;

  @Exclude()
  updated_at: Date;
}
