export type PpdbRegistrationState = 'open' | 'upcoming' | 'closed';

const DATE_ONLY_PREFIX = /^(\d{4}-\d{2}-\d{2})(?:$|T)/;

const wibCalendarDateFormatter = new Intl.DateTimeFormat('en-US-u-ca-gregory-nu-latn', {
  timeZone: 'Asia/Jakarta',
  calendar: 'gregory',
  numberingSystem: 'latn',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Prisma stores PPDB dates as calendar dates at UTC midnight. Preserve the
 * serialized calendar-date prefix instead of converting it through the device
 * timezone.
 */
export function ppdbDatabaseDate(value: unknown): string | null {
  if (typeof value === 'string') {
    const match = DATE_ONLY_PREFIX.exec(value);
    if (match) return match[1];
  }

  const date = value instanceof Date ? value : typeof value === 'string' ? new Date(value) : null;

  if (!date || Number.isNaN(date.getTime())) return null;

  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function wibCalendarDate(now: Date): string | null {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) return null;

  const parts = wibCalendarDateFormatter.formatToParts(now);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;

  if (!year || !month || !day) return null;
  return `${year}-${month}-${day}`;
}

export function getPpdbRegistrationState(
  startDateValue: unknown,
  endDateValue: unknown,
  now: Date,
): PpdbRegistrationState {
  const startDate = ppdbDatabaseDate(startDateValue);
  const endDate = ppdbDatabaseDate(endDateValue);
  const today = wibCalendarDate(now);

  if (!startDate || !endDate || !today || startDate > endDate) return 'closed';
  if (today < startDate) return 'upcoming';
  if (today > endDate) return 'closed';
  return 'open';
}
