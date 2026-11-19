const PPDB_DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const wibCalendarDateFormatter = new Intl.DateTimeFormat(
  'en-US-u-ca-gregory-nu-latn',
  {
    timeZone: 'Asia/Jakarta',
    calendar: 'gregory',
    numberingSystem: 'latn',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  },
);

export function parsePpdbCalendarDate(value: unknown): Date | null {
  if (typeof value !== 'string') return null;

  const match = PPDB_DATE_ONLY_PATTERN.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }

  return parsed;
}

export function formatPpdbDatabaseDate(value: unknown): string | null {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) return null;

  const year = value.getUTCFullYear();
  const month = String(value.getUTCMonth() + 1).padStart(2, '0');
  const day = String(value.getUTCDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function formatPpdbWibDate(now: Date): string | null {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) return null;

  const parts = wibCalendarDateFormatter.formatToParts(now);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;

  if (!year || !month || !day) return null;
  return `${year}-${month}-${day}`;
}
