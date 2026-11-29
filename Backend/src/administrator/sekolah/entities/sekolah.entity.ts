import { Sekolah as PrismaSekolah } from '@prisma/client';
import { Exclude } from 'class-transformer';

export class Sekolah implements PrismaSekolah {
  id!: number;
  site_id!: number;
  uuid!: string;

  name!: string | null;
  tagline!: string | null;
  logo!: string | null;
  icon!: string | null;
  theme_path!: string | null;
  alamat!: string | null;
  kabupaten_kota: string | null;
  description!: string | null;
  timezone!: string;
  primary_color!: string | null;
  secondary_color!: string | null;
  subscription_initialized_at!: Date | null;
  deletion_requested_at!: Date | null;
  @Exclude()
  telegram_bot_token!: string | null;
  @Exclude()
  telegram_chat_id!: string | null;
  meta!: Record<string, any> | null;
  @Exclude()
  jwt_secret_sekolah!: string;
  @Exclude()
  jwt_secret_expires_sekolah!: string;
  @Exclude()
  jwt_refresh_secret_sekolah!: string;
  @Exclude()
  jwt_refresh_secret_expires_sekolah!: string;
  latitude!: number | null;
  longitude!: number | null;
  attendance_radius!: number | null;

  facebook_url!: string | null;
  instagram_url!: string | null;
  youtube_url!: string | null;
  twitter_url!: string | null;
  tiktok_url!: string | null;
  whatsapp_number!: string | null;
  operational_hours!: string | null;
  @Exclude()
  access_token!: string | null;
  @Exclude()
  refresh_token!: string | null;

  username!: string;

  @Exclude()
  password!: string;

  subscription_start_at!: Date | null;

  subscription_end_at!: Date | null;

  brokerAssignments?: Array<{
    schoolBrokerId: number;
    brokerId: number;
    brokerName: string;
    feeAmount: string;
    isActive: boolean;
    revision: number;
  }>;

  @Exclude()
  created_at!: Date;

  @Exclude()
  updated_at!: Date;
}
