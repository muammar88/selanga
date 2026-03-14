import { Sekolah as PrismaSekolah } from '@prisma/client';
import { Exclude } from 'class-transformer';

export class Sekolah implements PrismaSekolah {
  id: number;
  uuid: string;
  name: string | null;
  logo: string | null;
  alamat: string | null;
  subscription_start_at: Date | null;
  subscription_end_at: Date | null;
  username: string;

  @Exclude()
  created_at: Date;

  @Exclude()
  updated_at: Date;

  @Exclude()
  password: string;

  @Exclude()
  theme_path: string | null;
}
