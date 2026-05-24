import { Exclude, Expose, Type } from 'class-transformer';

@Exclude()
class SekolahEntity {
  @Expose()
  id!: number;

  @Expose()
  name!: string | null;
}

@Exclude()
class TahunAjaranEntity {
  @Expose()
  id!: number;

  @Expose()
  name!: string;
}

export class FindAllPPDB {
  @Expose()
  id!: number;

  @Expose()
  sekolah_id!: number;

  @Expose()
  name!: string | null;

  @Expose()
  active!: boolean;

  @Expose()
  description!: string;

  @Expose()
  start_date!: Date;

  @Expose()
  end_date!: Date;

  @Expose()
  updated_at!: Date;

  @Expose()
  syarat_pdf!: string | null;

  @Expose()
  jadwal_note!: string | null;

  @Expose()
  @Type(() => SekolahEntity)
  sekolah?: SekolahEntity;

  @Expose()
  @Type(() => TahunAjaranEntity)
  tahunAjaran?: TahunAjaranEntity[];
}
