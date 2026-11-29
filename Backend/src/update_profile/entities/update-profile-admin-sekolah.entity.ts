import { Sekolah as PrismaSekolah } from '@prisma/client';
import { Exclude, Expose } from 'class-transformer';

export class SekolahProfile implements PrismaSekolah {
  @Expose()
  id!: number;

  @Exclude()
  site_id!: number;

  @Exclude()
  deletion_requested_at!: Date | null;

  @Expose()
  name!: string;

  @Expose()
  tagline!: string | null;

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
  timezone!: string;

  @Exclude()
  primary_color!: string | null;

  @Exclude()
  secondary_color!: string | null;

  @Exclude()
  telegram_bot_token!: string | null;

  @Exclude()
  telegram_chat_id!: string | null;

  @Exclude()
  subscription_start_at!: Date | null;

  @Exclude()
  subscription_end_at!: Date | null;

  @Exclude()
  subscription_initialized_at!: Date | null;

  @Exclude()
  logo!: string;

  @Exclude()
  meta!: string;

  @Exclude()
  jwt_secret_sekolah!: string | null;

  @Exclude()
  jwt_secret_expires_sekolah!: string | null;

  @Exclude()
  jwt_refresh_secret_sekolah!: string | null;

  @Exclude()
  jwt_refresh_secret_expires_sekolah!: string | null;

  @Exclude()
  latitude!: number | null;

  @Exclude()
  longitude!: number | null;

  @Exclude()
  kabupaten_kota!: string | null;

  @Exclude()
  attendance_radius!: number | null;

  @Exclude()
  facebook_url!: string | null;

  @Exclude()
  instagram_url!: string | null;

  @Exclude()
  youtube_url!: string | null;

  @Exclude()
  twitter_url!: string | null;

  @Exclude()
  tiktok_url!: string | null;

  @Exclude()
  whatsapp_number!: string | null;

  @Exclude()
  operational_hours!: string | null;

  @Exclude()
  access_token!: string | null;

  @Exclude()
  refresh_token!: string | null;

  @Exclude()
  created_at!: Date;

  @Exclude()
  updated_at!: Date;

  @Exclude()
  password!: string;
}
