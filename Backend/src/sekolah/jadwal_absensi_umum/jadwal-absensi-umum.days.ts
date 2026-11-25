import { BadRequestException } from '@nestjs/common';

export const JADWAL_DAYS_MESSAGE =
  'Hari wajib berisi 1 sampai 7 angka unik dari 1 (Senin) sampai 7 (Minggu).';

export function assertValidJadwalDays(days: unknown): number[] {
  if (
    !Array.isArray(days) ||
    days.length < 1 ||
    days.length > 7 ||
    days.some(
      (day) =>
        typeof day !== 'number' || !Number.isInteger(day) || day < 1 || day > 7,
    ) ||
    new Set(days).size !== days.length
  ) {
    throw new BadRequestException(JADWAL_DAYS_MESSAGE);
  }

  return [...days].sort((left, right) => left - right);
}
