import { API_URL } from '@/config/config';
import { getSchoolIconUrl } from '@/utils/schoolBranding';

export interface DefaultThemeContact {
  address?: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  hours?: string;
  map_url?: string;
}

export interface DefaultThemeSocial {
  name: string;
  url?: string | null;
  icon?: string;
}

export interface DefaultThemeSekolah {
  name?: string;
  tagline?: string;
  logo?: string | null;
  icon?: string | null;
  alamat?: string | null;
  description?: string | null;
  kabupaten_kota?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  operational_hours?: string | null;
  sosmed?: DefaultThemeSocial[];
  meta?: Record<string, any>;
}

export interface DefaultThemeLandingData {
  sekolah: DefaultThemeSekolah;
  statistik?: {
    total_siswa?: number;
    total_pegawai?: number;
    total_prestasi?: number;
    total_ekstrakurikuler?: number;
  };
  berita?: any[];
  agenda?: any[];
  gallery?: any[];
  pengumuman?: any[];
  ppdb?: { active?: boolean; name?: string } | null;
  ekstrakurikuler?: any[];
}

export function publicAssetUrl(value?: string | null): string {
  const path = value?.trim();
  if (!path) return '';
  if (/^(https?:)?\/\//i.test(path) || path.startsWith('data:') || path.startsWith('blob:')) {
    return path;
  }
  if (path.startsWith('/public/')) return `${API_URL}${path}`;
  if (path.startsWith('/')) return path;
  return `${API_URL}/public/${path.replace(/^\/+/, '')}`;
}

export function getSchoolLogoUrl(sekolah?: DefaultThemeSekolah | null): string {
  const logo = sekolah?.logo?.trim();
  if (!logo || ['default.webp', 'selanga.png'].includes(logo)) {
    return getSchoolIconUrl(sekolah?.icon, '/favicon-32x32.png');
  }
  if (/^(https?:)?\/\//i.test(logo) || logo.startsWith('/')) {
    return publicAssetUrl(logo);
  }
  return `${API_URL}/public/sekolah/logo/${logo}`;
}

export function getContactData(sekolah?: DefaultThemeSekolah | null): DefaultThemeContact {
  const contact = (sekolah?.meta?.contact ?? {}) as DefaultThemeContact;
  return {
    address: contact.address?.trim() || sekolah?.alamat?.trim() || '',
    phone: contact.phone?.trim() || '',
    whatsapp: contact.whatsapp?.trim() || '',
    email: contact.email?.trim() || '',
    hours: contact.hours?.trim() || sekolah?.operational_hours?.trim() || '',
    map_url: contact.map_url?.trim() || '',
  };
}

export function formatDate(value?: string | Date | null, style: 'short' | 'long' = 'long'): string {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: style === 'short' ? 'short' : 'long',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(value?: string | Date | null): string {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function plainText(value?: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === 'string' ? item.trim() : plainText(item)))
      .filter(Boolean);
  }
  if (typeof value === 'string' && value.trim()) {
    return value
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

export function contactHrefPhone(phone?: string): string {
  const normalized = phone?.replace(/[^\d+]/g, '') ?? '';
  return normalized ? `tel:${normalized}` : '';
}

export function whatsappHref(phone?: string): string {
  const normalized = phone?.replace(/\D/g, '') ?? '';
  if (!normalized) return '';
  return `https://wa.me/${normalized.startsWith('0') ? `62${normalized.slice(1)}` : normalized}`;
}

export function apiErrorMessage(error: unknown, fallback: string): string {
  const response = error as { response?: { data?: { message?: unknown } } };
  const message = response.response?.data?.message;
  if (Array.isArray(message)) return message.filter(Boolean).join(' ');
  if (typeof message === 'string' && message.trim()) return message;
  return fallback;
}

export function statsFromLanding(data?: DefaultThemeLandingData | null) {
  const stats = data?.statistik ?? {};
  return [
    { value: stats.total_siswa, label: 'Siswa aktif', visible: Number.isFinite(stats.total_siswa) },
    {
      value: stats.total_pegawai,
      label: 'Pendidik & pegawai',
      visible: Number.isFinite(stats.total_pegawai),
    },
    {
      value: stats.total_prestasi,
      label: 'Prestasi tercatat',
      visible: Number.isFinite(stats.total_prestasi),
    },
    {
      value: stats.total_ekstrakurikuler,
      label: 'Ekstrakurikuler',
      visible: Number.isFinite(stats.total_ekstrakurikuler),
    },
  ].filter((item) => item.visible);
}
