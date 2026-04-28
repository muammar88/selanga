import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class SummaryEntity {
  @Expose()
  total!: number;

  @Expose()
  lulus!: number;

  @Expose()
  tidak_lulus!: number;

  @Expose()
  pending!: number;
}
