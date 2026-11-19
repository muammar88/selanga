export function normalizePermitCalendarDate(value: unknown): Date | null {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
    return null;
  }

  return new Date(
    Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()),
  );
}

export function isPermitCalendarDateOrderValid(
  startPermitDate: unknown,
  endPermitDate: unknown,
): boolean {
  const normalizedStart = normalizePermitCalendarDate(startPermitDate);
  const normalizedEnd = normalizePermitCalendarDate(endPermitDate);

  return !normalizedStart || !normalizedEnd || normalizedStart <= normalizedEnd;
}
