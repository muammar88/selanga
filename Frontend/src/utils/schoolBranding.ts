import { API_URL } from '@/config/config';

const PLATFORM_FALLBACK_ICONS = new Set(['', 'favicon.ico', 'default.webp', 'selanga.png']);

export function getSchoolIconUrl(
  icon: string | null | undefined,
  fallback = '/favicon.ico',
): string {
  const normalizedIcon = icon?.trim() ?? '';

  if (PLATFORM_FALLBACK_ICONS.has(normalizedIcon)) {
    return fallback;
  }

  if (normalizedIcon.startsWith('/public/')) {
    return `${API_URL}${normalizedIcon}`;
  }

  if (/^(https?:)?\/\//i.test(normalizedIcon) || normalizedIcon.startsWith('/')) {
    return normalizedIcon;
  }

  return `${API_URL}/public/sekolah/icon/${normalizedIcon}`;
}
