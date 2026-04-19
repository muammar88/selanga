import { $Enums } from '@prisma/client';
import { Exclude, Expose, Type } from 'class-transformer';

@Exclude()
class SekolahEntity {
  @Expose()
  id!: number;

  @Expose()
  name!: string | null;
}

@Exclude()
class SiswaEntity {
  @Expose()
  id!: number;

  @Expose()
  name!: string;

  @Expose()
  nis!: string | null;
}

export class FindAllOrangTuaWali {
  @Expose()
  id!: number;

  @Expose()
  sekolah_id!: number;

  @Expose()
  name!: string | null;

  @Expose()
  telegram!: string | null;

  @Expose()
  gender!: $Enums.Gender;

  @Exclude()
  created_at!: Date;

  @Expose()
  updated_at!: Date;

  @Expose()
  @Type(() => SekolahEntity)
  sekolah?: SekolahEntity;

  @Expose()
  @Type(() => SiswaEntity)
  siswa?: SiswaEntity[];
}
