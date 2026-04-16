import { GroupSekolah as PrismaGroupSekolah } from '@prisma/client';
import { Exclude, Transform } from 'class-transformer';

export class GrupEntity implements PrismaGroupSekolah {
  id: number;

  @Exclude()
  sekolah_id: number;

  name: string;

  access: any;

  @Exclude()
  created_at: Date;

  updated_at: Date;
}
