import { Admin as PrismaAdmin } from '@prisma/client';
import { Exclude } from 'class-transformer';

export class Admin implements PrismaAdmin {
  id: number;
  fullname: string;
  username: string;
  created_at: Date;
  updated_at: Date;

  @Exclude()
  password: string;
}
