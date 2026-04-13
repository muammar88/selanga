import { OneTimeHolliday as PrismaOneTimeHolliday } from '@prisma/client';
import { Exclude } from 'class-transformer';

export class HariLiburEntity implements PrismaOneTimeHolliday {
  id: number;

  @Exclude()
  sekolah_id: number;

  holiday: Date;
  desc: string | null;

  @Exclude()
  created_at: Date;

  updated_at: Date;
}
