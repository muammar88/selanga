import { API_URL } from '@/config/config';

export function pegawaiInitials(name?: string | null): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '';
  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export function pegawaiPhotoUrl(photo?: string | null): string {
  const value = photo?.trim();
  if (!value) return '';
  if (value.startsWith('blob:') || value.startsWith('data:image/')) {
    return value;
  }
  if (/^[a-z][a-z\d+.-]*:/i.test(value) || value.startsWith('//')) {
    try {
      const parsed = new URL(value, window.location.origin);
      const apiOrigin = new URL(API_URL).origin;
      if (!['http:', 'https:'].includes(parsed.protocol) || parsed.origin !== apiOrigin) {
        return '';
      }
      return parsed.toString();
    } catch {
      return '';
    }
  }
  if (value.startsWith('/public/')) return `${API_URL}${value}`;
  return `${API_URL}/public/${value.replace(/^\/+/, '')}`;
}
