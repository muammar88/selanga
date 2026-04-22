import { TahunAjaran as PrismaTahunAjaran } from '@prisma/client';
import { Exclude } from 'class-transformer';

export class TahunAjaranEntity implements PrismaTahunAjaran {
  id: number;
  name: string | null;

  @Exclude()
  sekolah_id: number;

  start_date: Date;
  end_date: Date;

  @Exclude()
  created_at: Date;
  @Exclude()
  updated_at: Date;
}
