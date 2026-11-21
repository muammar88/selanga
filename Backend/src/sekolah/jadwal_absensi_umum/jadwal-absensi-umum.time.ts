import { BadRequestException } from '@nestjs/common';

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function parseJadwalTime(value: unknown): number | null {
  if (typeof value !== 'string') {
    return null;
  }

  const match = TIME_PATTERN.exec(value);
  if (!match) {
    return null;
  }

  return Number(match[1]) * 60 + Number(match[2]);
}

export function getJadwalDuration(
  startTime: unknown,
  endTime: unknown,
): number | null {
  const start = parseJadwalTime(startTime);
  const end = parseJadwalTime(endTime);

  if (start === null || end === null || end <= start) {
    return null;
  }

  return end - start;
}

export function assertValidJadwalTimeRules(
  startTime: unknown,
  endTime: unknown,
  toleranceMinutes: unknown,
): void {
  const duration = getJadwalDuration(startTime, endTime);

  if (duration === null) {
    throw new BadRequestException(
      'Jam mulai dan selesai wajib berformat HH:mm, dan jam selesai harus lebih besar dari jam mulai.',
    );
  }

  if (!Number.isSafeInteger(toleranceMinutes) || Number(toleranceMinutes) < 0) {
    throw new BadRequestException(
      'Toleransi harus berupa bilangan bulat minimal 0 menit.',
    );
  }

  if (Number(toleranceMinutes) > duration) {
    throw new BadRequestException(
      'Toleransi tidak boleh melebihi durasi sesi.',
    );
  }
}
