import { Room as PrismaRoom } from '@prisma/client';
import { Exclude } from 'class-transformer';

export class DaftarJurusanEntity implements PrismaRoom {
  id: number;

  @Exclude()
  sekolah_id: number;

  name: string;

  @Exclude()
  created_at: Date;

  // @Exclude()
  updated_at: Date;
}
