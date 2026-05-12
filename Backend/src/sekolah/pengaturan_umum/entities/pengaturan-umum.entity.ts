import { Sekolah as PrismaSekolah } from '@prisma/client';
import { JsonValue } from '@prisma/client/runtime/library';
import { Exclude } from 'class-transformer';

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
  alamat: string | null;
  kabupaten_kota: string | null;
  @Exclude()
  description: string | null;
  @Exclude()
  telegram_bot_token: string | null;
  @Exclude()
  telegram_chat_id: string | null;
  @Exclude()
  subscription_start_at: Date | null;
  @Exclude()
  subscription_end_at: Date | null;
  @Exclude()
  meta: JsonValue;
  latitude: number | null;
  longitude: number | null;
  attendance_radius: number | null;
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
