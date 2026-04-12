import { Kelas as PrismaKelas } from '@prisma/client';
import { Exclude, Type } from 'class-transformer';
import { DaftarJurusanEntity } from '../../daftar_jurusan/entities/daftar-jurusan.entity';

export class DaftarKelasEntity implements PrismaKelas {
  id: number;

  @Exclude()
  sekolah_id: number;

  stream_id: number;
  level: number | null;
  name: string;

  @Exclude()
  created_at: Date;

  updated_at: Date;

  @Type(() => DaftarJurusanEntity)
  stream?: DaftarJurusanEntity;
}
