import { Transform } from 'class-transformer';
import {
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { SCHOOL_TIMEZONE_OPTIONS } from '../../common/time/school-timezone';

function optionalNumber(value: unknown): number | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value === 'number') return value;

  const normalized = String(value).trim();
  if (normalized === '') return null;
  return Number(normalized);
}

export class UpdatePengaturanUmumDto {
  @IsString({ message: 'Nama harus berupa teks' })
  @IsOptional()
  name?: string;

  @IsString({ message: 'Tagline harus berupa teks' })
  @IsOptional()
  tagline?: string;

  @IsString({ message: 'Alamat harus berupa teks' })
  @IsOptional()
  alamat?: string;

  @IsString({ message: 'Address harus berupa teks' })
  @IsOptional()
  address?: string;

  @IsString({ message: 'Kabupaten kota harus berupa teks' })
  @IsOptional()
  kabupaten_kota?: string;

  @IsNumber({}, { message: 'Latitude harus berupa angka' })
  @IsOptional()
  @Transform(({ value }) => optionalNumber(value))
  latitude?: number | null;

  @IsNumber({}, { message: 'Longitude harus berupa angka' })
  @IsOptional()
  @Transform(({ value }) => optionalNumber(value))
  longitude?: number | null;

  @IsNumber({}, { message: 'Attendance radius harus berupa angka' })
  @IsOptional()
  @Transform(({ value }) => optionalNumber(value))
  attendance_radius?: number | null;

  @IsString({ message: 'Access token harus berupa teks' })
  @IsOptional()
  @MaxLength(8192, { message: 'Access token terlalu panjang' })
  @Matches(/^\S*$/, { message: 'Access token tidak boleh mengandung spasi' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  access_token?: string;

  @IsString({ message: 'Refresh token harus berupa teks' })
  @IsOptional()
  @MaxLength(8192, { message: 'Refresh token terlalu panjang' })
  @Matches(/^\S*$/, { message: 'Refresh token tidak boleh mengandung spasi' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  refresh_token?: string;

  @IsString({ message: 'Primary color harus berupa teks' })
  @IsOptional()
  primary_color?: string;

  @IsString({ message: 'Secondary color harus berupa teks' })
  @IsOptional()
  secondary_color?: string;

  @IsString({ message: 'Deskripsi harus berupa teks' })
  @IsOptional()
  description?: string;

  @IsString({ message: 'Zona waktu harus berupa teks' })
  @IsIn(SCHOOL_TIMEZONE_OPTIONS.map((option) => option.value), {
    message: 'Zona waktu sekolah tidak didukung',
  })
  @ValidateIf((_object, value) => value !== undefined)
  timezone?: string;

  @IsString({ message: 'Facebook URL harus berupa teks' })
  @IsOptional()
  facebook_url?: string;

  @IsString({ message: 'Instagram URL harus berupa teks' })
  @IsOptional()
  instagram_url?: string;

  @IsString({ message: 'YouTube URL harus berupa teks' })
  @IsOptional()
  youtube_url?: string;

  @IsString({ message: 'Twitter URL harus berupa teks' })
  @IsOptional()
  twitter_url?: string;

  @IsString({ message: 'TikTok URL harus berupa teks' })
  @IsOptional()
  tiktok_url?: string;

  @IsString({ message: 'WhatsApp Number harus berupa teks' })
  @IsOptional()
  whatsapp_number?: string;

  @IsString({ message: 'Jam Operasional harus berupa teks' })
  @IsOptional()
  operational_hours?: string;
}
