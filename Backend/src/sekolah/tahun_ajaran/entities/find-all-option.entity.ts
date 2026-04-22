import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class FindAllOption {
  @Expose()
  id!: number;

  @Expose()
  name!: string | null;
}
