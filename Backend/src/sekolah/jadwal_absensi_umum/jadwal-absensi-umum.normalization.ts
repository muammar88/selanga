export function normalizeJadwalAbsensiUmumName(value: unknown): string {
  if (typeof value !== 'string') {
    return '';
  }

  return value.trim().replace(/\s+/g, ' ');
}

export function normalizeJadwalAbsensiUmumSearch(value: unknown): string {
  return normalizeJadwalAbsensiUmumName(value).toLowerCase();
}
