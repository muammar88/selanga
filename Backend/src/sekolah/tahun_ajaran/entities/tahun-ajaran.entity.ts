import { Exclude } from 'class-transformer';

export class TahunAjaranEntity {
  id: number;
  name: string | null;

  @Exclude()
  sekolah_id: number;

  start_date: string;
  end_date: string;
  active: boolean;

  @Exclude()
  created_at: Date;
  @Exclude()
  updated_at: Date;
}
