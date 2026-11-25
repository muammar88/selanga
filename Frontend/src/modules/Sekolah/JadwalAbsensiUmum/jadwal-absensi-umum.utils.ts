export const DAY_OPTIONS = [
  { id: 1, name: 'Senin' },
  { id: 2, name: 'Selasa' },
  { id: 3, name: 'Rabu' },
  { id: 4, name: 'Kamis' },
  { id: 5, name: 'Jumat' },
  { id: 6, name: 'Sabtu' },
  { id: 7, name: 'Minggu' },
] as const;

export interface JadwalFormValues {
  jenis_absensi_umum_id: number | '';
  days_of_week: number[];
  name: string;
  start_time: string;
  tolerance_minutes: number | string;
  end_time: string;
  is_active: boolean;
}

export function getDayLabel(day: number): string {
  return DAY_OPTIONS.find((option) => option.id === day)?.name ?? '-';
}

export function sortJadwalDays(days: number[]): number[] {
  return [...days].sort((left, right) => left - right);
}

export function formatJadwalDays(days: number[]): string {
  return sortJadwalDays(days).map(getDayLabel).join(', ');
}

export function normalizeJadwalName(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function timeToMinutes(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) {
    return null;
  }

  return Number(match[1]) * 60 + Number(match[2]);
}

export function getSessionDuration(startTime: string, endTime: string): number | null {
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);

  if (start === null || end === null || end <= start) {
    return null;
  }

  return end - start;
}

export function validateJadwalForm(values: JadwalFormValues): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = normalizeJadwalName(values.name);
  const tolerance = Number(values.tolerance_minutes);
  const duration = getSessionDuration(values.start_time, values.end_time);

  if (
    values.jenis_absensi_umum_id === '' ||
    !Number.isSafeInteger(Number(values.jenis_absensi_umum_id)) ||
    Number(values.jenis_absensi_umum_id) < 1
  ) {
    errors.jenis_absensi_umum_id = 'Jenis absensi wajib dipilih.';
  }

  if (values.days_of_week.length === 0) {
    errors.days_of_week = 'Pilih minimal satu hari.';
  } else if (
    values.days_of_week.some((day) => !Number.isInteger(day) || day < 1 || day > 7) ||
    new Set(values.days_of_week).size !== values.days_of_week.length
  ) {
    errors.days_of_week = 'Pilihan hari tidak valid.';
  }

  if (!name) {
    errors.name = 'Nama sesi wajib diisi.';
  } else if (name.length > 100) {
    errors.name = 'Nama sesi maksimal 100 karakter.';
  }

  if (!values.start_time) {
    errors.start_time = 'Jam mulai wajib diisi.';
  } else if (timeToMinutes(values.start_time) === null) {
    errors.start_time = 'Jam mulai tidak valid.';
  }

  if (!values.end_time) {
    errors.end_time = 'Jam selesai wajib diisi.';
  } else if (timeToMinutes(values.end_time) === null) {
    errors.end_time = 'Jam selesai tidak valid.';
  } else if (!errors.start_time && duration === null) {
    errors.end_time = 'Jam selesai harus lebih besar dari jam mulai.';
  }

  if (!Number.isInteger(tolerance) || tolerance < 0) {
    errors.tolerance_minutes = 'Toleransi harus berupa bilangan bulat minimal 0.';
  } else if (duration !== null && tolerance > duration) {
    errors.tolerance_minutes = 'Toleransi tidak boleh melebihi durasi sesi.';
  }

  return errors;
}

export function formatTolerance(minutes: number): string {
  return `${minutes} menit`;
}

const htmlEscapes: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#039;',
};

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => htmlEscapes[character]);
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  const response = (error as { response?: { data?: { message?: unknown } } } | undefined)?.response
    ?.data?.message;

  if (typeof response === 'string' && response.trim().length > 0) {
    return response;
  }

  if (Array.isArray(response) && typeof response[0] === 'string' && response[0].trim().length > 0) {
    return response[0];
  }

  return fallback;
}
