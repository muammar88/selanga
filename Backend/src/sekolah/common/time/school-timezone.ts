import { AttendanceEvaluation } from '@prisma/client';

export const DEFAULT_SCHOOL_TIMEZONE = 'Asia/Jakarta';
export const SCHOOL_TIMEZONE_OPTIONS = [
  { value: 'Asia/Jakarta', label: 'WIB - Asia/Jakarta' },
  { value: 'Asia/Makassar', label: 'WITA - Asia/Makassar' },
  { value: 'Asia/Jayapura', label: 'WIT - Asia/Jayapura' },
] as const;

const SUPPORTED_TIMEZONES = new Set<string>(
  SCHOOL_TIMEZONE_OPTIONS.map((option) => option.value),
);

const WEEKDAY_NAMES = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  "Jum'at",
  'Sabtu',
] as const;

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

export const EVALUATION_REASONS = {
  HISTORICAL: 'Data historis belum dievaluasi',
  CHECK_OUT_WITHOUT_CHECK_IN: 'Absen masuk belum tercatat',
  HOLIDAY: 'Hari libur sekolah',
  NO_SCHEDULE: 'Jadwal kerja untuk hari ini tidak tersedia',
  INCOMPLETE_SCHEDULE: 'Jam masuk wajib belum dikonfigurasi',
  INVALID_TIMEZONE: 'Zona waktu sekolah tidak valid',
  INVALID_SCHEDULE: 'Konfigurasi jam masuk wajib tidak valid',
} as const;

export const ATTENDANCE_EVALUATION_LABELS: Record<
  AttendanceEvaluation,
  string
> = {
  [AttendanceEvaluation.ON_TIME]: 'Tepat waktu',
  [AttendanceEvaluation.LATE]: 'Terlambat',
  [AttendanceEvaluation.NOT_EVALUATED]: 'Belum dievaluasi',
};

type DateParts = {
  year: number;
  month: number;
  day: number;
};

type TimeParts = {
  hour: number;
  minute: number;
  second: number;
};

type ZonedParts = DateParts &
  TimeParts & {
    weekdayIndex: number;
  };

export type AttendanceEvaluationResult = {
  attendanceEvaluation: AttendanceEvaluation;
  evaluationReason: string | null;
  scheduledStartTimeSnapshot: string | null;
  lateToleranceMinutesSnapshot: number | null;
  evaluationTimezoneSnapshot: string;
};

export const isSupportedSchoolTimezone = (timezone: string): boolean =>
  SUPPORTED_TIMEZONES.has(timezone);

export const isValidSchoolTime = (value: string): boolean =>
  /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

export const parseSchoolDate = (value: string): DateParts => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match)
    throw new RangeError('Tanggal harus menggunakan format YYYY-MM-DD');

  const parts = {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
  const date = new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day, 12, 0, 0),
  );

  if (
    date.getUTCFullYear() !== parts.year ||
    date.getUTCMonth() !== parts.month - 1 ||
    date.getUTCDate() !== parts.day
  ) {
    throw new RangeError('Tanggal tidak valid');
  }

  return parts;
};

export const parseSchoolTime = (
  value: string,
  allowSeconds = false,
): TimeParts => {
  const pattern = allowSeconds
    ? /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/
    : /^([01]\d|2[0-3]):([0-5]\d)$/;
  const match = pattern.exec(value);

  if (!match) {
    throw new RangeError(
      allowSeconds
        ? 'Waktu harus menggunakan format HH:mm atau HH:mm:ss'
        : 'Waktu harus menggunakan format HH:mm',
    );
  }

  return {
    hour: Number(match[1]),
    minute: Number(match[2]),
    second: Number(match[3] ?? 0),
  };
};

const getZonedParts = (instant: Date, timezone: string): ZonedParts => {
  if (!isSupportedSchoolTimezone(timezone)) {
    throw new RangeError('Zona waktu sekolah tidak valid');
  }

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    calendar: 'gregory',
    numberingSystem: 'latn',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    weekday: 'short',
    hourCycle: 'h23',
  });
  const parts = Object.fromEntries(
    formatter
      .formatToParts(instant)
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, part.value]),
  );
  const weekdayIndex = [
    'Sun',
    'Mon',
    'Tue',
    'Wed',
    'Thu',
    'Fri',
    'Sat',
  ].indexOf(parts.weekday);

  if (weekdayIndex < 0) {
    throw new RangeError('Hari tidak dapat ditentukan');
  }

  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
    weekdayIndex,
  };
};

export const schoolDateTimeToInstant = (
  date: string,
  time: string,
  timezone: string,
): Date => {
  const dateParts = parseSchoolDate(date);
  const timeParts = parseSchoolTime(time, true);
  const target = Date.UTC(
    dateParts.year,
    dateParts.month - 1,
    dateParts.day,
    timeParts.hour,
    timeParts.minute,
    timeParts.second,
  );
  let candidate = target;

  for (let attempt = 0; attempt < 3; attempt++) {
    const actual = getZonedParts(new Date(candidate), timezone);
    const actualAsUtc = Date.UTC(
      actual.year,
      actual.month - 1,
      actual.day,
      actual.hour,
      actual.minute,
      actual.second,
    );
    const correction = target - actualAsUtc;

    if (correction === 0) break;
    candidate += correction;
  }

  return new Date(candidate);
};

export const toSchoolDateOnly = (date: string): Date => {
  const parts = parseSchoolDate(date);
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
};

export const getSchoolWeekdayIndex = (
  date: string,
  timezone: string,
): number => {
  const noon = schoolDateTimeToInstant(date, '12:00', timezone);
  return getZonedParts(noon, timezone).weekdayIndex;
};

export const getSchoolWeekdayName = (weekdayIndex: number): string => {
  const name = WEEKDAY_NAMES[weekdayIndex];
  if (!name) throw new RangeError('Hari tidak valid');
  return name;
};

export const normalizeWorkDayName = (name: string | null): string =>
  (name ?? '')
    .toLocaleLowerCase('id-ID')
    .replace(/[^a-z]/g, '')
    .replace('jumaat', 'jumat');

export const formatSchoolDateTime = (
  instant: Date,
  timezone: string,
): string => {
  const parts = getZonedParts(instant, timezone);
  return `${String(parts.day).padStart(2, '0')} ${
    MONTH_NAMES[parts.month - 1]
  } ${parts.year} ${String(parts.hour).padStart(2, '0')}:${String(
    parts.minute,
  ).padStart(2, '0')}`;
};

export const formatSchoolDate = (instant: Date, timezone: string): string => {
  const parts = getZonedParts(instant, timezone);
  return `${String(parts.day).padStart(2, '0')} ${
    MONTH_NAMES[parts.month - 1]
  } ${parts.year}`;
};

export const getSchoolDateString = (
  instant: Date,
  timezone: string,
): string => {
  const parts = getZonedParts(instant, timezone);
  return `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(
    parts.day,
  ).padStart(2, '0')}`;
};

export const formatSchoolTime = (instant: Date, timezone: string): string => {
  const parts = getZonedParts(instant, timezone);
  return `${String(parts.hour).padStart(2, '0')}:${String(
    parts.minute,
  ).padStart(2, '0')}`;
};

export const formatDateOnly = (date: Date): string =>
  `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(
    2,
    '0',
  )}-${String(date.getUTCDate()).padStart(2, '0')}`;

export const evaluateAttendancePunctuality = ({
  checkIn,
  presensiDate,
  scheduledStartTime,
  lateToleranceMinutes,
  timezone,
  holidayReason,
  unavailableReason,
}: {
  checkIn: Date;
  presensiDate: string;
  scheduledStartTime: string | null;
  lateToleranceMinutes: number | null;
  timezone: string;
  holidayReason?: string;
  unavailableReason?: string;
}): AttendanceEvaluationResult => {
  const snapshot = {
    scheduledStartTimeSnapshot: scheduledStartTime,
    lateToleranceMinutesSnapshot: lateToleranceMinutes,
    evaluationTimezoneSnapshot: timezone,
  };
  const notEvaluated = (evaluationReason: string) => ({
    attendanceEvaluation: AttendanceEvaluation.NOT_EVALUATED,
    evaluationReason,
    ...snapshot,
  });

  if (!isSupportedSchoolTimezone(timezone)) {
    return notEvaluated(EVALUATION_REASONS.INVALID_TIMEZONE);
  }
  if (holidayReason) return notEvaluated(holidayReason);
  if (unavailableReason) return notEvaluated(unavailableReason);
  if (!scheduledStartTime) {
    return notEvaluated(EVALUATION_REASONS.INCOMPLETE_SCHEDULE);
  }
  if (
    lateToleranceMinutes === null ||
    !Number.isInteger(lateToleranceMinutes) ||
    lateToleranceMinutes < 0
  ) {
    return notEvaluated(EVALUATION_REASONS.INVALID_SCHEDULE);
  }

  try {
    const deadline =
      schoolDateTimeToInstant(
        presensiDate,
        scheduledStartTime,
        timezone,
      ).getTime() +
      lateToleranceMinutes * 60_000;

    return {
      attendanceEvaluation:
        checkIn.getTime() <= deadline
          ? AttendanceEvaluation.ON_TIME
          : AttendanceEvaluation.LATE,
      evaluationReason: null,
      ...snapshot,
    };
  } catch {
    return notEvaluated(EVALUATION_REASONS.INVALID_SCHEDULE);
  }
};
