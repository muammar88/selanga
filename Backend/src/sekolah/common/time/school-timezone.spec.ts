import { AttendanceEvaluation } from '@prisma/client';
import {
  EVALUATION_REASONS,
  evaluateAttendancePunctuality,
  getSchoolWeekdayIndex,
  getSchoolWeekdayName,
  parseSchoolDate,
  schoolDateTimeToInstant,
} from './school-timezone';

describe('school timezone and attendance evaluation', () => {
  const timezone = 'Asia/Jakarta';
  const presensiDate = '2026-11-23';

  const evaluate = (checkInTime: string, tolerance = 15) =>
    evaluateAttendancePunctuality({
      checkIn: schoolDateTimeToInstant(presensiDate, checkInTime, timezone),
      presensiDate,
      scheduledStartTime: '08:00',
      lateToleranceMinutes: tolerance,
      timezone,
    });

  it.each([
    ['07:55:00', AttendanceEvaluation.ON_TIME],
    ['08:00:00', AttendanceEvaluation.ON_TIME],
    ['08:10:00', AttendanceEvaluation.ON_TIME],
    ['08:15:00', AttendanceEvaluation.ON_TIME],
    ['08:15:01', AttendanceEvaluation.LATE],
    ['08:16:00', AttendanceEvaluation.LATE],
    ['08:20:00', AttendanceEvaluation.LATE],
  ])('evaluates %s as %s', (checkInTime, expected) => {
    expect(evaluate(checkInTime).attendanceEvaluation).toBe(expected);
  });

  it('supports a zero-minute tolerance at second precision', () => {
    expect(evaluate('08:00:00', 0).attendanceEvaluation).toBe(
      AttendanceEvaluation.ON_TIME,
    );
    expect(evaluate('08:00:01', 0).attendanceEvaluation).toBe(
      AttendanceEvaluation.LATE,
    );
  });

  it.each([
    [
      'missing schedule',
      {
        configuredStart: null,
        unavailableReason: undefined,
        expectedReason: EVALUATION_REASONS.INCOMPLETE_SCHEDULE,
      },
    ],
    [
      'unavailable schedule',
      {
        configuredStart: null,
        unavailableReason: EVALUATION_REASONS.NO_SCHEDULE,
        expectedReason: EVALUATION_REASONS.NO_SCHEDULE,
      },
    ],
    [
      'holiday',
      {
        configuredStart: '08:00',
        holidayReason: EVALUATION_REASONS.HOLIDAY,
        expectedReason: EVALUATION_REASONS.HOLIDAY,
      },
    ],
  ])('returns NOT_EVALUATED for %s', (_label, input) => {
    const result = evaluateAttendancePunctuality({
      checkIn: schoolDateTimeToInstant(presensiDate, '08:10:00', timezone),
      presensiDate,
      scheduledStartTime: input.configuredStart,
      lateToleranceMinutes: 15,
      timezone,
      holidayReason: (input as { holidayReason?: string }).holidayReason,
      unavailableReason: (input as { unavailableReason?: string })
        .unavailableReason,
    });

    expect(result.attendanceEvaluation).toBe(
      AttendanceEvaluation.NOT_EVALUATED,
    );
    expect(result.evaluationReason).toBe(input.expectedReason);
  });

  it.each([
    ['Asia/Jakarta', '2026-11-23T01:15:00.000Z'],
    ['Asia/Makassar', '2026-11-23T00:15:00.000Z'],
    ['Asia/Jayapura', '2026-11-22T23:15:00.000Z'],
  ])('converts 08:15 in %s to the correct instant', (zone, expected) => {
    expect(
      schoolDateTimeToInstant(presensiDate, '08:15:00', zone).toISOString(),
    ).toBe(expected);
  });

  it('maps Monday and Sunday from names instead of database IDs', () => {
    expect(
      getSchoolWeekdayName(getSchoolWeekdayIndex('2026-11-23', timezone)),
    ).toBe('Senin');
    expect(
      getSchoolWeekdayName(getSchoolWeekdayIndex('2026-11-22', timezone)),
    ).toBe('Minggu');
  });

  it.each(['2026-02-29', '2026-13-01', '2026-00-10'])(
    'rejects impossible date %s',
    (value) => {
      expect(() => parseSchoolDate(value)).toThrow(RangeError);
    },
  );

  it('keeps evaluation independent from the process timezone', () => {
    const originalTimezone = process.env.TZ;
    try {
      process.env.TZ = 'UTC';
      const inUtc = evaluate('08:20:00');
      process.env.TZ = 'America/New_York';
      const inNewYork = evaluate('08:20:00');

      expect(inUtc).toEqual(inNewYork);
      expect(inUtc.attendanceEvaluation).toBe(AttendanceEvaluation.LATE);
    } finally {
      if (originalTimezone === undefined) delete process.env.TZ;
      else process.env.TZ = originalTimezone;
    }
  });
});
