import { Sekolah as PrismaSekolah } from '@prisma/client';
import { Exclude } from 'class-transformer';

export class Sekolah implements PrismaSekolah {
  id!: number;
  site_id!: number;
  uuid!: string;

  name!: string | null;
  logo!: string | null;
  icon!: string | null;
  theme_path!: string | null;
  alamat!: string | null;
  kabupaten_kota: string | null;
  description!: string | null;
  meta!: Record<string, any> | null;
  access_token!: string;
  refresh_token!: string;
  latitude!: number | null;
  longitude!: number | null;
  attendance_radius!: number | null;

  username!: string;

  @Exclude()
  password!: string;

  subscription_start_at!: Date | null;

  subscription_end_at!: Date | null;

  @Exclude()
  created_at!: Date;

  @Exclude()
  updated_at!: Date;
}
