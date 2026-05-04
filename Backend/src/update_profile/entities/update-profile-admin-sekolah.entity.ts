import { Sekolah as PrismaSekolah } from '@prisma/client';
import { Exclude, Expose } from 'class-transformer';

export class SekolahProfile implements PrismaSekolah {
  @Expose()
  id!: number;

  @Exclude()
  site_id!: number;

  @Expose()
  name!: string;

  @Expose()
  username!: string;

  @Exclude()
  alamat!: string;

  @Expose()
  uuid!: string;

  @Exclude()
  icon!: string | null;

  @Exclude()
  theme_path!: string | null;

  @Exclude()
  description!: string | null;

  @Exclude()
  subscription_start_at!: Date | null;

  @Exclude()
  subscription_end_at!: Date | null;

  @Exclude()
  logo!: string;

  @Exclude()
  meta!: string;

  @Exclude()
  access_token!: string;

  @Exclude()
  refresh_token!: string;

  @Exclude()
  latitude!: number | null;

  @Exclude()
  longitude!: number | null;

  @Exclude()
  kabupaten_kota!: string | null;

  @Exclude()
  attendance_radius!: number | null;

  @Exclude()
  created_at!: Date;

  @Exclude()
  updated_at!: Date;

  @Exclude()
  password!: string;
}
