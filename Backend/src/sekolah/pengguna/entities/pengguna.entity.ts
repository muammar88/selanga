import { UserSekolah } from '@prisma/client';
import { Type } from 'class-transformer';

class RelasiPegawai {
  id!: number;
  name!: string;
  nip!: string | null;
  photo!: string | null;
}

class RelasiGrup {
  id!: number;
  name!: string;
}

export class PenggunaEntity implements Omit<UserSekolah, 'access'> {
  id!: number;
  sekolah_id!: number;
  pegawai_id!: number;
  group_id!: number;
  access?: any;
  created_at!: Date;
  updated_at!: Date | any;

  @Type(() => RelasiPegawai)
  pegawai?: RelasiPegawai;

  @Type(() => RelasiGrup)
  groupSekolah?: RelasiGrup;

  constructor(partial: Partial<PenggunaEntity>) {
    Object.assign(this, partial);
  }
}
