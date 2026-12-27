import {
  isCompleteWorkTime,
  validateWorkTimeWindow,
  WORK_TIME_REASON_CODES,
} from './work-time-window';

describe('work time window validation', () => {
  it('accepts separated ranges and equal start/end within one range', () => {
    expect(
      validateWorkTimeWindow({
        start_check_in: '08:00',
        end_check_in: '13:30',
        start_check_out: '13:31',
        end_check_out: '23:30',
      }),
    ).toMatchObject({ valid: true, complete: true, reasonCode: null });

    expect(
      validateWorkTimeWindow({
        start_check_in: '08:00',
        end_check_in: '08:00',
        start_check_out: '08:01',
        end_check_out: '08:01',
      }),
    ).toMatchObject({ valid: true, complete: true });
  });

  it('rejects overlap including when check-out starts at the check-in end', () => {
    const overlap = validateWorkTimeWindow({
      start_check_in: '08:00',
      end_check_in: '13:30',
      start_check_out: '10:30',
      end_check_out: '23:30',
    });
    expect(overlap).toMatchObject({
      valid: false,
      reasonCode: WORK_TIME_REASON_CODES.OVERLAP,
      field: 'start_check_out',
    });
    expect(overlap.message).toContain('bertumpang tindih');

    expect(
      validateWorkTimeWindow({
        start_check_in: '08:00',
        end_check_in: '13:30',
        start_check_out: '13:30',
        end_check_out: '23:30',
      }),
    ).toMatchObject({
      valid: false,
      reasonCode: WORK_TIME_REASON_CODES.OVERLAP,
    });
  });

  it.each([
    ['reversed check-in', '08:00', '07:59', '09:00', '10:00', 'end_check_in'],
    ['reversed check-out', '08:00', '09:00', '16:00', '15:59', 'end_check_out'],
    [
      'cross-midnight check-in',
      '23:00',
      '01:00',
      '02:00',
      '03:00',
      'end_check_in',
    ],
  ])(
    'rejects %s',
    (_label, startIn, endIn, startOut, endOut, expectedField) => {
      expect(
        validateWorkTimeWindow({
          start_check_in: startIn,
          end_check_in: endIn,
          start_check_out: startOut,
          end_check_out: endOut,
        }),
      ).toMatchObject({
        valid: false,
        reasonCode: WORK_TIME_REASON_CODES.INVALID,
        field: expectedField,
      });
    },
  );

  it('distinguishes incomplete and malformed values', () => {
    expect(
      validateWorkTimeWindow({
        start_check_in: '08:00',
        end_check_in: null,
        start_check_out: '13:31',
        end_check_out: '23:30',
      }),
    ).toMatchObject({
      valid: false,
      complete: false,
      reasonCode: WORK_TIME_REASON_CODES.INCOMPLETE,
    });
    expect(
      validateWorkTimeWindow({
        start_check_in: '8:00',
        end_check_in: '13:30',
        start_check_out: '13:31',
        end_check_out: '23:30',
      }),
    ).toMatchObject({
      valid: false,
      reasonCode: WORK_TIME_REASON_CODES.INVALID,
      field: 'start_check_in',
    });
  });

  it('requires every window plus a valid mandatory start to be complete', () => {
    const validWindows = {
      start_check_in: '08:00',
      end_check_in: '13:30',
      start_check_out: '13:31',
      end_check_out: '23:30',
    };
    expect(
      isCompleteWorkTime({
        ...validWindows,
        scheduled_start_time: '08:00',
      }),
    ).toBe(true);
    expect(
      isCompleteWorkTime({
        ...validWindows,
        scheduled_start_time: null,
      }),
    ).toBe(false);
    expect(
      isCompleteWorkTime({
        ...validWindows,
        start_check_out: '10:30',
        scheduled_start_time: '08:00',
      }),
    ).toBe(false);
  });
});
