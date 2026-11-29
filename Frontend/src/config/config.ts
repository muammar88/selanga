import { getApiBaseUrl } from '@/utils/apiBase';

export const API_URL = getApiBaseUrl();

export function resolveApiMediaUrl(path: string | null | undefined): string | null {
  const value = path?.trim();
  if (!value) return null;
  if (/^(?:https?:|blob:|data:|\/\/)/i.test(value)) return value;
  return `${API_URL}${value.startsWith('/') ? '' : '/'}${value}`;
}
