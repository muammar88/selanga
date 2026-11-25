import { describe, expect, it } from 'vitest';
import {
  escapeHtml,
  formatJadwalDays,
  getDayLabel,
  getSessionDuration,
  normalizeJadwalName,
  sortJadwalDays,
  timeToMinutes,
  validateJadwalForm,
} from '../jadwal-absensi-umum.utils';

const validForm = {
  jenis_absensi_umum_id: 12,
  days_of_week: [1],
  name: 'Salat Subuh',
  start_time: '04:30',
  tolerance_minutes: 10,
  end_time: '05:15',
  is_active: true,
};

describe('jadwal absensi umum frontend helpers', () => {
  it('normalizes names and maps all seven days', () => {
    expect(normalizeJadwalName('  Salat   Subuh ')).toBe('Salat Subuh');
    expect(getDayLabel(1)).toBe('Senin');
    expect(getDayLabel(7)).toBe('Minggu');
    expect(getDayLabel(8)).toBe('-');
    expect(sortJadwalDays([4, 1, 3])).toEqual([1, 3, 4]);
    expect(formatJadwalDays([4, 1, 3])).toBe('Senin, Rabu, Kamis');
  });

  it.each(['00:00', '04:30', '23:59'])('accepts strict time %s', (value) => {
    expect(timeToMinutes(value)).not.toBeNull();
  });

  it.each(['7:00', '24:00', '12:60', '04:30:00', '2026-11-21T04:30'])(
    'rejects non-canonical time %s',
    (value) => {
      expect(timeToMinutes(value)).toBeNull();
    },
  );

  it('requires same-day end after start and validates tolerance boundaries', () => {
    expect(getSessionDuration('23:30', '00:30')).toBeNull();
    expect(validateJadwalForm({ ...validForm, tolerance_minutes: 0 })).toEqual({});
    expect(validateJadwalForm({ ...validForm, tolerance_minutes: 45 })).toEqual({});
    expect(validateJadwalForm({ ...validForm, tolerance_minutes: 46 }).tolerance_minutes).toContain(
      'melebihi durasi',
    );
  });

  it('rejects empty names, invalid days, master IDs, and times', () => {
    const errors = validateJadwalForm({
      ...validForm,
      jenis_absensi_umum_id: '',
      days_of_week: [8],
      name: '   ',
      start_time: '24:00',
      tolerance_minutes: -1,
      end_time: '',
    });

    expect(errors).toMatchObject({
      jenis_absensi_umum_id: expect.any(String),
      days_of_week: expect.any(String),
      name: expect.any(String),
      start_time: expect.any(String),
      tolerance_minutes: expect.any(String),
      end_time: expect.any(String),
    });
  });

  it('requires at least one unique day and rejects invalid day values', () => {
    expect(validateJadwalForm({ ...validForm, days_of_week: [] }).days_of_week).toContain(
      'minimal satu',
    );
    expect(validateJadwalForm({ ...validForm, days_of_week: [1, 1] }).days_of_week).toContain(
      'tidak valid',
    );
    expect(validateJadwalForm({ ...validForm, days_of_week: [1, 8] }).days_of_week).toContain(
      'tidak valid',
    );
  });

  it('escapes API-provided names used by the HTML confirmation message', () => {
    expect(escapeHtml('<img src=x onerror="alert(1)">')).toBe(
      '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;',
    );
  });
});
