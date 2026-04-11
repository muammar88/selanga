import { $Enums, Permit as PrismaPermit } from '@prisma/client';
import { Exclude } from 'class-transformer';

export class PermitEntity implements PrismaPermit {
  id: number;

  @Exclude()
  sekolah_id: number;

  @Exclude()
  pegawai_id: number;

  start_permit_date: Date;
  end_permit_date: Date;
  type: $Enums.PermitType;

  @Exclude()
  created_at: Date;

  @Exclude()
  updated_at: Date;
}
