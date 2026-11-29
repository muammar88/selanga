import { Sekolah as PrismaSekolah } from '@prisma/client';
import { JsonValue } from '@prisma/client/runtime/library';
import { Exclude, Expose } from 'class-transformer';

export class PengaturanUmumEntity implements PrismaSekolah {
  name: string | null;
  tagline: string | null;
  @Exclude()
  id: number;
  @Exclude()
  site_id: number;
  @Exclude()
  uuid: string;
  logo: string | null;
  icon: string | null;
  @Exclude()
  theme_path: string | null;
  @Exclude()
  deletion_requested_at: Date | null;
  alamat: string | null;
  kabupaten_kota: string | null;
  description: string | null;
  timezone: string;
  primary_color: string | null;
  secondary_color: string | null;
  @Exclude()
  telegram_bot_token: string | null;
  @Exclude()
  telegram_chat_id: string | null;
  @Exclude()
  subscription_start_at: Date | null;
  @Exclude()
  subscription_end_at: Date | null;
  @Exclude()
  subscription_initialized_at: Date | null;
  meta: JsonValue;
  latitude: number | null;
  longitude: number | null;
  attendance_radius: number | null;
  facebook_url: string | null;
  instagram_url: string | null;
  youtube_url: string | null;
  twitter_url: string | null;
  tiktok_url: string | null;
  whatsapp_number: string | null;
  operational_hours: string | null;
  @Exclude()
  access_token: string | null;
  @Exclude()
  refresh_token: string | null;
  @Expose()
  has_access_token: boolean;
  @Expose()
  has_refresh_token: boolean;
  @Exclude()
  username: string;
  @Exclude()
  password: string;
  @Exclude()
  jwt_secret_sekolah: string | null;
  @Exclude()
  jwt_secret_expires_sekolah: string | null;
  @Exclude()
  jwt_refresh_secret_sekolah: string | null;
  @Exclude()
  jwt_refresh_secret_expires_sekolah: string | null;
  @Exclude()
  created_at: Date;
  @Exclude()
  updated_at: Date;
}
