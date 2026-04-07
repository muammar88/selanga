import { Subject as PrismaSubject } from '@prisma/client';
import { Exclude } from 'class-transformer';

export class Subject implements PrismaSubject {
  id: number;
  sekolah_id: number;
  name: string | null;

  @Exclude()
  created_at: Date;

  // @Exclude()
  updated_at: Date;
}
