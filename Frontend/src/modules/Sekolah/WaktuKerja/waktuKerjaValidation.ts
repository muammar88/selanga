export type WorkTimeConfigurationDraft = {
  work_day_id: string | number;
  scheduled_start_time: string;
  late_tolerance_minutes: string | number;
  start_check_in: string;
  end_check_in: string;
  start_check_out: string;
  end_check_out: string;
};

export type WorkTimeValidationResult = {
  valid: boolean;
  fieldErrors: Record<string, string>;
  message?: string;
  reasonCode?: string;
  field?: keyof WorkTimeConfigurationDraft;
};

const SCHOOL_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const toMinutes = (value: string) => {
  const [hour, minute] = value.split(':').map(Number);
  return hour * 60 + minute;
};

export const validateWorkTimeConfiguration = (
  input: WorkTimeConfigurationDraft,
): WorkTimeValidationResult => {
  const fieldErrors: Record<string, string> = {};

  if (!input.work_day_id) {
    fieldErrors.work_day_id = 'Pilih hari kerja.';
  }
  if (!input.scheduled_start_time) {
    fieldErrors.scheduled_start_time = 'Jam masuk wajib tidak boleh kosong.';
  } else if (!SCHOOL_TIME_PATTERN.test(input.scheduled_start_time)) {
    fieldErrors.scheduled_start_time = 'Jam masuk wajib harus menggunakan format 24 jam HH:mm.';
  }
  const tolerance = Number(input.late_tolerance_minutes);
  if (!Number.isInteger(tolerance) || tolerance < 0) {
    fieldErrors.late_tolerance_minutes = 'Toleransi harus bilangan bulat minimal 0 menit.';
  }

  const requiredFields: Array<{
    field: keyof WorkTimeConfigurationDraft;
    emptyMessage: string;
  }> = [
    {
      field: 'start_check_in',
      emptyMessage: 'Batas awal masuk tidak boleh kosong.',
    },
    {
      field: 'end_check_in',
      emptyMessage: 'Batas akhir masuk tidak boleh kosong.',
    },
    {
      field: 'start_check_out',
      emptyMessage: 'Batas awal pulang tidak boleh kosong.',
    },
    {
      field: 'end_check_out',
      emptyMessage: 'Batas akhir pulang tidak boleh kosong.',
    },
  ];
  for (const { field, emptyMessage } of requiredFields) {
    const value = String(input[field] ?? '');
    if (!value) {
      fieldErrors[field] = emptyMessage;
    } else if (!SCHOOL_TIME_PATTERN.test(value)) {
      fieldErrors[field] = `${field} harus menggunakan format 24 jam HH:mm.`;
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    const firstField = Object.keys(fieldErrors)[0];
    return {
      valid: false,
      fieldErrors,
      message: fieldErrors[firstField],
      field: firstField as keyof WorkTimeConfigurationDraft,
    };
  }

  const startCheckIn = toMinutes(input.start_check_in);
  const endCheckIn = toMinutes(input.end_check_in);
  const startCheckOut = toMinutes(input.start_check_out);
  const endCheckOut = toMinutes(input.end_check_out);

  if (startCheckIn > endCheckIn) {
    const message =
      'Rentang absen masuk tidak valid: batas awal harus sebelum atau sama dengan batas akhir masuk.';
    return {
      valid: false,
      fieldErrors: { end_check_in: message },
      message,
      reasonCode: 'work_time_invalid',
      field: 'end_check_in',
    };
  }
  if (endCheckIn >= startCheckOut) {
    const message =
      'Rentang absen masuk dan pulang bertumpang tindih. Rentang absen pulang harus dimulai setelah batas akhir absen masuk.';
    return {
      valid: false,
      fieldErrors: { start_check_out: message },
      message,
      reasonCode: 'work_time_overlap',
      field: 'start_check_out',
    };
  }
  if (startCheckOut > endCheckOut) {
    const message =
      'Rentang absen pulang tidak valid: batas awal harus sebelum atau sama dengan batas akhir pulang.';
    return {
      valid: false,
      fieldErrors: { end_check_out: message },
      message,
      reasonCode: 'work_time_invalid',
      field: 'end_check_out',
    };
  }

  return { valid: true, fieldErrors: {} };
};
