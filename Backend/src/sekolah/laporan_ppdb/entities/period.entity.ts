import { Exclude, Expose, Type } from 'class-transformer';

@Exclude()
class TahunAjaranEntity {
  @Expose()
  id!: number;

  @Expose()
  name!: string;
}

@Exclude()
export class PeriodEntity {
  @Expose()
  id!: number;

  @Expose()
  name!: string;

  @Expose()
  active!: boolean;

  @Expose()
  @Type(() => TahunAjaranEntity)
  tahunAjaran?: TahunAjaranEntity;
}
