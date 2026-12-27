export const WORK_TIME_REASON_CODES = {
  INCOMPLETE: 'work_time_incomplete',
  INVALID: 'work_time_invalid',
  OVERLAP: 'work_time_overlap',
} as const;

export type WorkTimeWindowInput = {
  start_check_in: string | null | undefined;
  end_check_in: string | null | undefined;
  start_check_out: string | null | undefined;
  end_check_out: string | null | undefined;
};

export type WorkTimeValidation = {
  valid: boolean;
  complete: boolean;
  reasonCode:
    | typeof WORK_TIME_REASON_CODES.INCOMPLETE
    | typeof WORK_TIME_REASON_CODES.INVALID
    | typeof WORK_TIME_REASON_CODES.OVERLAP
    | null;
  message: string | null;
  field: keyof WorkTimeWindowInput | null;
};

const SCHOOL_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const toMinutes = (value: string): number => {
  const [hour, minute] = value.split(':').map(Number);
  return hour * 60 + minute;
};

export const validateWorkTimeWindow = (
  input: WorkTimeWindowInput,
): WorkTimeValidation => {
  const fields = [
    'start_check_in',
    'end_check_in',
    'start_check_out',
    'end_check_out',
  ] as const;

  for (const field of fields) {
    const value = input[field];
    if (value == null || value.trim() === '') {
      return {
        valid: false,
        complete: false,
        reasonCode: WORK_TIME_REASON_CODES.INCOMPLETE,
        message:
          field === 'start_check_in' || field === 'end_check_in'
            ? 'Rentang absen masuk belum lengkap. Isi batas awal dan akhir masuk.'
            : 'Rentang absen pulang belum lengkap. Isi batas awal dan akhir pulang.',
        field,
      };
    }
    if (!SCHOOL_TIME_PATTERN.test(value)) {
      return {
        valid: false,
        complete: false,
        reasonCode: WORK_TIME_REASON_CODES.INVALID,
        message: `${field} harus menggunakan format 24 jam HH:mm.`,
        field,
      };
    }
  }

  const startCheckIn = toMinutes(input.start_check_in!);
  const endCheckIn = toMinutes(input.end_check_in!);
  const startCheckOut = toMinutes(input.start_check_out!);
  const endCheckOut = toMinutes(input.end_check_out!);

  if (startCheckIn > endCheckIn) {
    return {
      valid: false,
      complete: true,
      reasonCode: WORK_TIME_REASON_CODES.INVALID,
      message:
        'Rentang absen masuk tidak valid: batas awal harus sebelum atau sama dengan batas akhir masuk.',
      field: 'end_check_in',
    };
  }
  if (endCheckIn >= startCheckOut) {
    return {
      valid: false,
      complete: true,
      reasonCode: WORK_TIME_REASON_CODES.OVERLAP,
      message:
        'Rentang absen masuk dan pulang bertumpang tindih. Rentang absen pulang harus dimulai setelah batas akhir absen masuk.',
      field: 'start_check_out',
    };
  }
  if (startCheckOut > endCheckOut) {
    return {
      valid: false,
      complete: true,
      reasonCode: WORK_TIME_REASON_CODES.INVALID,
      message:
        'Rentang absen pulang tidak valid: batas awal harus sebelum atau sama dengan batas akhir pulang.',
      field: 'end_check_out',
    };
  }

  return {
    valid: true,
    complete: true,
    reasonCode: null,
    message: null,
    field: null,
  };
};

export const isCompleteWorkTime = (input: {
  scheduled_start_time: string | null | undefined;
  start_check_in: string | null | undefined;
  end_check_in: string | null | undefined;
  start_check_out: string | null | undefined;
  end_check_out: string | null | undefined;
}): boolean =>
  Boolean(
    input.scheduled_start_time &&
    SCHOOL_TIME_PATTERN.test(input.scheduled_start_time) &&
    validateWorkTimeWindow(input).valid,
  );
