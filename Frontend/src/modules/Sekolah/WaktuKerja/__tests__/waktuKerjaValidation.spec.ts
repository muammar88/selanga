import { describe, expect, it } from 'vitest';
import { validateWorkTimeConfiguration } from '../waktuKerjaValidation';

const valid = {
  work_day_id: 1,
  scheduled_start_time: '08:00',
  late_tolerance_minutes: 15,
  start_check_in: '08:00',
  end_check_in: '13:30',
  start_check_out: '13:31',
  end_check_out: '23:30',
};

describe('validasi rentang waktu kerja', () => {
  it('menerima rentang terpisah dan rentang satu menit', () => {
    expect(validateWorkTimeConfiguration(valid)).toEqual({
      valid: true,
      fieldErrors: {},
    });
    expect(
      validateWorkTimeConfiguration({
        ...valid,
        end_check_in: '08:00',
        start_check_out: '08:01',
        end_check_out: '08:01',
      }).valid,
    ).toBe(true);
  });

  it('menolak overlap dan batas masuk yang sama dengan awal pulang', () => {
    expect(
      validateWorkTimeConfiguration({
        ...valid,
        start_check_out: '10:30',
      }),
    ).toMatchObject({
      valid: false,
      reasonCode: 'work_time_overlap',
      field: 'start_check_out',
    });
    expect(
      validateWorkTimeConfiguration({
        ...valid,
        start_check_out: '13:30',
      }),
    ).toMatchObject({
      valid: false,
      reasonCode: 'work_time_overlap',
    });
  });

  it('menolak urutan terbalik dan lintas tengah malam', () => {
    expect(
      validateWorkTimeConfiguration({
        ...valid,
        start_check_in: '23:00',
        end_check_in: '01:00',
      }),
    ).toMatchObject({
      valid: false,
      reasonCode: 'work_time_invalid',
      field: 'end_check_in',
    });
    expect(
      validateWorkTimeConfiguration({
        ...valid,
        start_check_out: '23:30',
        end_check_out: '13:31',
      }),
    ).toMatchObject({
      valid: false,
      reasonCode: 'work_time_invalid',
      field: 'end_check_out',
    });
  });

  it('mempertahankan validasi wajib dan format 24 jam', () => {
    expect(
      validateWorkTimeConfiguration({
        ...valid,
        start_check_out: '13.31',
      }),
    ).toMatchObject({
      valid: false,
      fieldErrors: {
        start_check_out: expect.stringContaining('HH:mm'),
      },
    });
  });
});
