import { Exclude, Expose, Type } from 'class-transformer';

export class PegawaiMinimalEntity {
  @Expose()
  id!: number;

  @Expose()
  name!: string;

  @Expose()
  photo?: string | null;
}

export class ParentMinimalEntity {
  @Expose()
  id!: number;

  @Expose()
  title!: string;
}

export class StrukturOrganisasiEntity {
  @Expose()
  id!: number;

  @Exclude()
  sekolah_id!: number;

  @Expose()
  pegawai_id!: number | null;

  @Expose()
  parent_id!: number | null;

  @Expose()
  title!: string;

  @Expose()
  sort_order!: number;

  @Expose()
  created_at!: Date;

  @Expose()
  updated_at!: string | null | Date;

  @Expose()
  @Type(() => PegawaiMinimalEntity)
  pegawai?: PegawaiMinimalEntity;

  @Expose()
  @Type(() => ParentMinimalEntity)
  parent?: ParentMinimalEntity;
}
