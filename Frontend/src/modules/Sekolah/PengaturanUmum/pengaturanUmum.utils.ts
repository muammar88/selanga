import {
  DEFAULT_SCHOOL_PRIMARY_COLOR,
  DEFAULT_SCHOOL_SECONDARY_COLOR,
  getSchoolIconUrl,
  getSchoolLogoUrl,
  normalizeSchoolColor,
  resolveSchoolColors,
  type SchoolColors,
} from '@/utils/schoolBranding';
import { resolveApiMediaUrl } from '@/config/config';

export interface PengaturanUmumForm {
  name: string;
  tagline: string;
  alamat: string;
  kabupaten_kota: string;
  primary_color: string;
  secondary_color: string;
  latitude: string;
  longitude: string;
  attendance_radius: string;
  access_token: string;
  refresh_token: string;
  description: string;
  timezone: string;
  facebook_url: string;
  instagram_url: string;
  youtube_url: string;
  twitter_url: string;
  tiktok_url: string;
  whatsapp_number: string;
  operational_hours: string;
}

export interface AppliedPengaturanUmum {
  currentLogo: string;
  currentIcon: string;
  currentSidebarBuildingImage: string;
  hasAccessToken: boolean;
  hasRefreshToken: boolean;
  colors: SchoolColors;
}

export type SchoolColorField = 'primary_color' | 'secondary_color';
export type SchoolColorErrors = Partial<Record<SchoolColorField, string>>;

export interface NormalizedSchoolColorFields {
  primary_color: string;
  secondary_color: string;
  errors: SchoolColorErrors;
}

export interface PengaturanUmumResponse {
  name?: unknown;
  tagline?: unknown;
  alamat?: unknown;
  kabupaten_kota?: unknown;
  primary_color?: unknown;
  secondary_color?: unknown;
  latitude?: unknown;
  longitude?: unknown;
  attendance_radius?: unknown;
  description?: unknown;
  timezone?: unknown;
  facebook_url?: unknown;
  instagram_url?: unknown;
  youtube_url?: unknown;
  twitter_url?: unknown;
  tiktok_url?: unknown;
  whatsapp_number?: unknown;
  operational_hours?: unknown;
  logo?: string | null;
  icon?: string | null;
  has_access_token?: boolean;
  has_refresh_token?: boolean;
  meta?: {
    colors?: {
      primary?: unknown;
      secondary?: unknown;
    };
    sidebar_building_image?: unknown;
    [key: string]: unknown;
  } | null;
}

export function createPengaturanUmumForm(): PengaturanUmumForm {
  return {
    name: '',
    tagline: '',
    alamat: '',
    kabupaten_kota: '',
    primary_color: DEFAULT_SCHOOL_PRIMARY_COLOR,
    secondary_color: DEFAULT_SCHOOL_SECONDARY_COLOR,
    latitude: '',
    longitude: '',
    attendance_radius: '',
    access_token: '',
    refresh_token: '',
    description: '',
    timezone: 'Asia/Jakarta',
    facebook_url: '',
    instagram_url: '',
    youtube_url: '',
    twitter_url: '',
    tiktok_url: '',
    whatsapp_number: '',
    operational_hours: '',
  };
}

function text(value: unknown): string {
  return value === null || value === undefined ? '' : String(value);
}

function inputNumber(value: unknown, emptyFallback = ''): string {
  return value === null || value === undefined || value === '' ? emptyFallback : String(value);
}

export function normalizePengaturanUmumColors(
  primaryColor: unknown,
  secondaryColor: unknown,
): NormalizedSchoolColorFields {
  const primary = normalizeSchoolColor(primaryColor);
  const secondary = normalizeSchoolColor(secondaryColor);
  const errors: SchoolColorErrors = {};

  if (!primary) {
    errors.primary_color = 'Warna utama harus berupa kode hex, misalnya #FFFFFF.';
  }
  if (!secondary) {
    errors.secondary_color = 'Warna sekunder harus berupa kode hex, misalnya #0F2155.';
  }

  return {
    primary_color: primary ?? '',
    secondary_color: secondary ?? '',
    errors,
  };
}

export function resetPengaturanUmumColors(form: PengaturanUmumForm): void {
  form.primary_color = DEFAULT_SCHOOL_PRIMARY_COLOR;
  form.secondary_color = DEFAULT_SCHOOL_SECONDARY_COLOR;
}

export function applyPengaturanUmumResponse(
  form: PengaturanUmumForm,
  data: PengaturanUmumResponse,
): AppliedPengaturanUmum {
  const colors = resolveSchoolColors(data.primary_color, data.secondary_color, data.meta?.colors);

  form.name = text(data.name);
  form.tagline = text(data.tagline);
  form.alamat = text(data.alamat);
  form.kabupaten_kota = text(data.kabupaten_kota);
  form.primary_color = colors.primary;
  form.secondary_color = colors.secondary;
  form.latitude = inputNumber(data.latitude);
  form.longitude = inputNumber(data.longitude);
  form.attendance_radius = inputNumber(data.attendance_radius, '100');
  form.access_token = '';
  form.refresh_token = '';
  form.description = text(data.description);
  form.timezone = text(data.timezone) || 'Asia/Jakarta';
  form.facebook_url = text(data.facebook_url);
  form.instagram_url = text(data.instagram_url);
  form.youtube_url = text(data.youtube_url);
  form.twitter_url = text(data.twitter_url);
  form.tiktok_url = text(data.tiktok_url);
  form.whatsapp_number = text(data.whatsapp_number);
  form.operational_hours = text(data.operational_hours);

  return {
    currentLogo: getSchoolLogoUrl(data.logo),
    currentIcon: getSchoolIconUrl(data.icon),
    currentSidebarBuildingImage:
      resolveApiMediaUrl(
        typeof data.meta?.sidebar_building_image === 'string'
          ? data.meta.sidebar_building_image
          : null,
      ) ?? '',
    hasAccessToken: data.has_access_token === true,
    hasRefreshToken: data.has_refresh_token === true,
    colors,
  };
}

export function buildPengaturanUmumFormData(form: PengaturanUmumForm): FormData {
  const formData = new FormData();

  for (const [key, value] of Object.entries(form)) {
    if (key === 'access_token' || key === 'refresh_token') {
      if (value) formData.append(key, value);
      continue;
    }
    formData.append(key, value);
  }

  return formData;
}
