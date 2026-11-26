import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Day } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  formatDateOnly,
  formatSchoolTime,
  getSchoolDateString,
  getSchoolWeekdayIndex,
  getSchoolWeekdayName,
  isSupportedSchoolTimezone,
  normalizeWorkDayName,
  parseSchoolDate,
  toSchoolDateOnly,
} from 'src/sekolah/common/time/school-timezone';
import type { MonthRange } from 'src/sekolah/common/time/month-range';
export { resolveMonthRange } from 'src/sekolah/common/time/month-range';
export type { MonthRange } from 'src/sekolah/common/time/month-range';

export interface EmployeeAttendanceIdentity {
  pegawai_id: number;
  sekolah_id: number;
  sekolah_uuid: string;
}

export type MobileAttendanceIdentity = EmployeeAttendanceIdentity;

export interface EmployeeAttendanceLocationPayload {
  latitude: number;
  longitude: number;
  accuracy: number;
  captured_at: string;
}

export const getAttendanceSchool = async (
  prisma: PrismaService,
  identity: EmployeeAttendanceIdentity,
) => {
  const school = await prisma.sekolah.findFirst({
    where: {
      id: identity.sekolah_id,
      uuid: identity.sekolah_uuid,
    },
    select: {
      id: true,
      uuid: true,
      timezone: true,
      name: true,
      latitude: true,
      longitude: true,
      attendance_radius: true,
    },
  });

  if (!school) {
    throw new NotFoundException('Sekolah pada sesi tidak ditemukan');
  }
  if (!isSupportedSchoolTimezone(school.timezone)) {
    throw new BadRequestException(
      'Zona waktu sekolah tidak valid. Hubungi administrator sekolah.',
    );
  }

  return school;
};

export const getAttendanceDateContext = (
  timezone: string,
  now: Date = new Date(),
) => {
  const date = getSchoolDateString(now, timezone);
  const weekdayIndex = getSchoolWeekdayIndex(date, timezone);
  const weekdayName = getSchoolWeekdayName(weekdayIndex);

  return {
    date,
    weekdayIndex,
    weekdayName,
    weekday: normalizeWorkDayName(weekdayName),
    scheduleDay: weekdayName
      .toLocaleLowerCase('id-ID')
      .replace(/[^a-z]/g, '')
      .replace('jumaat', 'jumat') as Day,
    time: formatSchoolTime(now, timezone),
  };
};

export const countDatesInMonth = (
  start: Date,
  end: Date,
  range: MonthRange,
): number => {
  const first = start.getTime() > range.start.getTime() ? start : range.start;
  const last = end.getTime() < range.end.getTime() ? end : range.end;
  if (first.getTime() > last.getTime()) return 0;

  return Math.floor((last.getTime() - first.getTime()) / 86_400_000) + 1;
};

export const formatAttendanceMoment = (
  instant: Date | null,
  timestampTimezone: string | null | undefined,
  schoolTimezone: string,
) => {
  if (!instant) return null;
  const timezone =
    timestampTimezone && isSupportedSchoolTimezone(timestampTimezone)
      ? timestampTimezone
      : schoolTimezone;

  return {
    at: instant.toISOString(),
    display_time: formatSchoolTime(instant, timezone),
  };
};

export const formatDateOnlyValue = formatDateOnly;
