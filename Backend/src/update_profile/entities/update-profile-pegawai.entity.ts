import {
  Gender,
  Pegawai as PrismaPegawai,
  StatusAktif,
  StatusPegawai,
} from '@prisma/client';
import { Exclude, Expose } from 'class-transformer';

export class PegawaiProfile implements PrismaPegawai {
  @Expose()
  id: number;

  @Expose()
  uuid: string;

  @Expose()
  name: string;

  @Expose()
  nip: string;

  @Expose()
  photo: string | null;

  @Expose()
  username: string;

  @Expose()
  jabatan_id: number;

  @Exclude()
  sekolah_id: number;

  @Exclude()
  gender: Gender;

  @Exclude()
  status_pegawai: StatusPegawai;

  @Exclude()
  status_aktif: StatusAktif;

  @Exclude()
  jabatan_sekolah: string;

  @Exclude()
  created_at: Date;

  @Exclude()
  updated_at: Date;

  @Exclude()
  password: string;

  @Exclude()
  refresh_token: string;

  @Exclude()
  sekolah?: unknown;
}
