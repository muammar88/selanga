import { ConflictException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  DEFAULT_SCHOOL_TIMEZONE,
  formatDateOnly,
  getSchoolDateString,
  isSupportedSchoolTimezone,
  toSchoolDateOnly,
} from './school-timezone';

export type AcademicYearRecord = {
  id: number;
  name: string | null;
  start_date: Date;
  end_date: Date;
};

export type CurrentAcademicYearContext = {
  date: string;
  timezone: string;
  academic_year: {
    id: number;
    name: string | null;
    start_date: string;
    end_date: string;
  } | null;
};

export const resolveCurrentAcademicYear = async (
  prisma: PrismaService,
  sekolahId: number,
  now: Date = new Date(),
): Promise<CurrentAcademicYearContext> => {
  const school = await prisma.sekolah.findUnique({
    where: { id: sekolahId },
    select: { timezone: true },
  });
  const timezone =
    school?.timezone && isSupportedSchoolTimezone(school.timezone)
      ? school.timezone
      : DEFAULT_SCHOOL_TIMEZONE;
  const date = getSchoolDateString(now, timezone);
  const years = await prisma.tahunAjaran.findMany({
    where: {
      sekolah_id: sekolahId,
      active: true,
    },
    orderBy: [{ id: 'asc' }],
    take: 2,
    select: {
      id: true,
      name: true,
      start_date: true,
      end_date: true,
    },
  });

  if (years.length > 1) {
    throw new ConflictException(
      'Lebih dari satu tahun ajaran aktif. Perbaiki status tahun ajaran terlebih dahulu.',
    );
  }

  const year = years[0] ?? null;
  return {
    date,
    timezone,
    academic_year: year
      ? {
          id: year.id,
          name: year.name,
          start_date: formatDateOnly(year.start_date),
          end_date: formatDateOnly(year.end_date),
        }
      : null,
  };
};

export const resolveAcademicYearForDate = async (
  prisma: PrismaService,
  sekolahId: number,
  date: string,
  knownTimezone?: string,
): Promise<CurrentAcademicYearContext> => {
  let timezone = knownTimezone;
  if (timezone && !isSupportedSchoolTimezone(timezone)) {
    timezone = undefined;
  }
  if (!timezone) {
    const school = await prisma.sekolah.findUnique({
      where: { id: sekolahId },
      select: { timezone: true },
    });
    timezone =
      school?.timezone && isSupportedSchoolTimezone(school.timezone)
        ? school.timezone
        : DEFAULT_SCHOOL_TIMEZONE;
  }
  const today = toSchoolDateOnly(date);
  const years = await prisma.tahunAjaran.findMany({
    where: {
      sekolah_id: sekolahId,
      start_date: { lte: today },
      end_date: { gte: today },
    },
    orderBy: [{ start_date: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      name: true,
      start_date: true,
      end_date: true,
    },
  });

  if (years.length > 1) {
    const labels = years
      .map(
        (year) =>
          year.name ??
          `${formatDateOnly(year.start_date)} - ${formatDateOnly(year.end_date)}`,
      )
      .join(', ');
    throw new ConflictException(
      `Lebih dari satu tahun ajaran mencakup tanggal ${date} (${labels}). Perbaiki rentang tahun ajaran terlebih dahulu.`,
    );
  }

  const year = years[0] ?? null;
  return {
    date,
    timezone,
    academic_year: year
      ? {
          id: year.id,
          name: year.name,
          start_date: formatDateOnly(year.start_date),
          end_date: formatDateOnly(year.end_date),
        }
      : null,
  };
};
