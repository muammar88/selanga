import { AnnualHolliday as PrismaAnnualHolliday } from '@prisma/client';
import { Exclude } from 'class-transformer';

export class HariLiburTahunanEntity implements PrismaAnnualHolliday {
  id: number;
  day: number;
  month: number;

  @Exclude()
  sekolah_id: number;

  desc: string | null;

  @Exclude()
  created_at: Date;

  updated_at: Date;
}
