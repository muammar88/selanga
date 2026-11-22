import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class FindAllOption {
  @Expose()
  id!: number;

  @Expose()
  name!: string | null;

  @Expose()
  start_date!: string;

  @Expose()
  end_date!: string;

  @Expose()
  is_current!: boolean;
}
