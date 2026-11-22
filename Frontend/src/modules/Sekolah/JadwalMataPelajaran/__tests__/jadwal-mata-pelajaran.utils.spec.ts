import { describe, expect, it } from 'vitest';
import {
  buildDayCoverageRows,
  escapeHtml,
  findUniqueCurrentAcademicYear,
  getApiErrorMessage,
} from '../utils';

const year = (
  id: number,
  is_current: boolean,
): {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
} => ({
  id,
  name: `Year ${id}`,
  start_date: '2026-07-01',
  end_date: '2027-06-30',
  is_current,
});

describe('jadwal mata pelajaran page helpers', () => {
  it('auto-selects only an unambiguous current year', () => {
    expect(
      findUniqueCurrentAcademicYear([year(1, false), year(2, true)]),
    ).toMatchObject({ id: 2 });
    expect(
      findUniqueCurrentAcademicYear([year(1, true), year(2, true)]),
    ).toBeNull();
    expect(findUniqueCurrentAcademicYear([year(1, false)])).toBeNull();
  });

  it('extracts actionable API messages and escapes confirmation names', () => {
    expect(
      getApiErrorMessage(
        { response: { data: { message: 'Tahun ajaran di luar rentang.' } } },
        'fallback',
      ),
    ).toBe('Tahun ajaran di luar rentang.');
    expect(getApiErrorMessage({}, 'fallback')).toBe('fallback');
    expect(escapeHtml('<script>"x"</script>')).toBe(
      '&lt;script&gt;&quot;x&quot;&lt;/script&gt;',
    );
  });

  it('builds class-day coverage from master classes and aggregate counts', () => {
    const result = buildDayCoverageRows(
      {
        tahun_ajaran_id: 4,
        classes: [
          { id: 3, name: 'XI IPA 1', level: 11 },
          { id: 1, name: 'Pra-Kelas', level: 0 },
          { id: 2, name: 'X IPA 1', level: 10 },
        ],
        counts: [
          { kelas_id: 2, day: 'senin', count: 2 },
          { kelas_id: 2, day: 'selasa', count: 1 },
          { kelas_id: 3, day: 'senin', count: 1 },
          { kelas_id: 3, day: 'selasa', count: 1 },
        ],
      },
      ['senin', 'selasa'],
      'all',
      '',
    );

    expect(result.rows.map((row) => row.kelas.id)).toEqual([1, 2, 3]);
    expect(result.rows[0]).toMatchObject({ emptyDayCount: 2 });
    expect(result.rows[1].days[0]).toEqual({
      day: 'senin',
      count: 2,
      empty: false,
    });
    expect(result.rows[2].emptyDayCount).toBe(0);
    expect(result.summary).toEqual({
      classCount: 3,
      classesWithEmptyDay: 1,
      emptyPairCount: 2,
    });

    const levelZero = buildDayCoverageRows(
      {
        tahun_ajaran_id: 4,
        classes: [{ id: 1, name: 'Pra-Kelas', level: 0 }],
        counts: [],
      },
      ['senin'],
      '0',
      'pra',
    );
    expect(levelZero.rows).toHaveLength(1);
  });
});
