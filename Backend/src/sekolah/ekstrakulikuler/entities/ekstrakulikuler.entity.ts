import { Exclude, Expose } from 'class-transformer';

export class EkstrakulikulerEntity {
  @Expose()
  id!: number;

  @Exclude()
  sekolah_id!: number;

  @Expose()
  name!: string;

  @Expose()
  slug!: string | null;

  @Expose()
  description!: string | null;

  @Expose()
  image!: string | null;

  @Expose()
  coach!: string | null;

  @Expose()
  schedule!: string | null;

  @Expose()
  created_at!: Date;

  @Expose()
  updated_at!: string | null | Date;
}
