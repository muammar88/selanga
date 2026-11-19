import {
  formatPpdbDatabaseDate,
  formatPpdbWibDate,
  parsePpdbCalendarDate,
} from './ppdb-calendar-date';

describe('PPDB calendar date helpers', () => {
  it.each(['2026-02-28', '2026-06-01', '2024-02-29'])(
    'parses strict calendar date %s',
    (value) => {
      expect(parsePpdbCalendarDate(value)).toEqual(
        new Date(`${value}T00:00:00.000Z`),
      );
    },
  );

  it.each([
    '2026-02-30',
    '2026-13-01',
    '2026-00-10',
    '2026-1-01',
    '01-06-2026',
    '2026-06-01T00:00:00.000Z',
    '',
  ])('rejects invalid date-only input %s', (value) => {
    expect(parsePpdbCalendarDate(value)).toBeNull();
  });

  it('reads a Prisma DATE value from its UTC date components', () => {
    expect(formatPpdbDatabaseDate(new Date('2026-06-30T00:00:00.000Z'))).toBe(
      '2026-06-30',
    );
    expect(formatPpdbDatabaseDate(new Date('2026-06-30T15:30:00.000Z'))).toBe(
      '2026-06-30',
    );
    expect(formatPpdbDatabaseDate('2026-06-30')).toBeNull();
  });

  it.each([
    ['2026-05-31T16:59:59.999Z', '2026-05-31'],
    ['2026-05-31T17:00:00.000Z', '2026-06-01'],
    ['2026-06-30T16:59:59.999Z', '2026-06-30'],
    ['2026-06-30T17:00:00.000Z', '2026-07-01'],
  ])('maps server time %s to WIB calendar date %s', (value, expected) => {
    expect(formatPpdbWibDate(new Date(value))).toBe(expected);
  });
});
