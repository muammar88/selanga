import { Spp as PrismaSpp } from '@prisma/client';
import { Exclude } from 'class-transformer';

export class SppFee implements PrismaSpp {
  id: number;
  @Exclude()
  sekolah_id: number;
  level: number;
  amount: number | null;
  active: boolean;

  @Exclude()
  created_at: Date;

  updated_at: Date;
}
