import { Exclude, Expose, Type } from 'class-transformer';

@Exclude()
class TahunAjaranEntity {
  @Expose()
  name!: string;
}

@Exclude()
class PpdbEntity {
  @Expose()
  name!: string;

  @Expose()
  start_date!: Date;

  @Expose()
  end_date!: Date;

  @Expose()
  active!: boolean;

  @Expose()
  @Type(() => TahunAjaranEntity)
  tahunAjaran?: TahunAjaranEntity;
}

@Exclude()
export class FindAllPendaftarPPDB {
  @Expose()
  id!: number;

  @Expose()
  name!: string | null;

  @Expose()
  nem!: string | null;

  @Expose()
  status_lulus!: string;

  @Expose()
  updated_at!: Date;

  @Expose()
  @Type(() => PpdbEntity)
  ppdb?: PpdbEntity;
}
