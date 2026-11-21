export function normalizeJenisAbsensiUmumName(value: unknown): string {
  if (typeof value !== 'string') {
    return '';
  }

  return value.trim().replace(/\s+/g, ' ');
}

export function normalizeJenisAbsensiUmumSearch(value: unknown): string {
  return normalizeJenisAbsensiUmumName(value).toLowerCase();
}

export function normalizeJenisAbsensiUmumDescription(
  value: unknown,
): string | null | unknown {
  if (typeof value !== 'string') {
    return value;
  }

  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
}
