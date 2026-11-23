import type {
  JadwalDaySummary,
  JadwalHari,
} from '@/service/sekolah/jadwal_mata_pelajaran';
import {
  findUniqueActiveAcademicYear,
  getTahunAjaranLabel,
  toTahunAjaranSelectOptions,
  type TahunAjaranOption,
} from '@/utils/tahun-ajaran';

export {
  findUniqueActiveAcademicYear,
  getTahunAjaranLabel,
  toTahunAjaranSelectOptions,
  type TahunAjaranOption,
};

export const JADWAL_HARI_OPTIONS: Array<{
  id: JadwalHari;
  name: string;
}> = [
  { id: 'senin', name: 'Senin' },
  { id: 'selasa', name: 'Selasa' },
  { id: 'rabu', name: 'Rabu' },
  { id: 'kamis', name: 'Kamis' },
  { id: 'jumat', name: 'Jumat' },
  { id: 'sabtu', name: 'Sabtu' },
  { id: 'minggu', name: 'Minggu' },
];

export const JADWAL_HARI_LABELS = Object.fromEntries(
  JADWAL_HARI_OPTIONS.map((option) => [option.id, option.name]),
) as Record<JadwalHari, string>;

export const isJadwalHari = (value: unknown): value is JadwalHari =>
  typeof value === 'string' &&
  JADWAL_HARI_OPTIONS.some((option) => option.id === value);

export type DayCoverageRow = {
  kelas: JadwalDaySummary['classes'][number];
  days: Array<{
    day: JadwalHari;
    count: number;
    empty: boolean;
  }>;
  emptyDayCount: number;
};

export const buildDayCoverageRows = (
  summary: JadwalDaySummary,
  days: JadwalHari[],
  level: string,
  search: string,
) => {
  const counts = new Map(
    summary.counts.map((count) => [
      `${count.kelas_id}:${count.day}`,
      count.count,
    ]),
  );
  const query = search.trim().toLocaleLowerCase('id-ID');
  const rows = summary.classes
    .filter(
      (kelas) =>
        (level === 'all' || String(kelas.level) === level) &&
        (!query ||
          (kelas.name ?? '').toLocaleLowerCase('id-ID').includes(query)),
    )
    .sort(
      (left, right) =>
        (left.name ?? '').localeCompare(right.name ?? '', 'id') ||
        left.id - right.id,
    )
    .map((kelas) => {
      const dayCells = days.map((day) => {
        const count = counts.get(`${kelas.id}:${day}`) ?? 0;
        return { day, count, empty: count === 0 };
      });
      return {
        kelas,
        days: dayCells,
        emptyDayCount: dayCells.filter((cell) => cell.empty).length,
      };
    });

  return {
    rows,
    summary: {
      classCount: rows.length,
      classesWithEmptyDay: rows.filter((row) => row.emptyDayCount > 0).length,
      emptyPairCount: rows.reduce(
        (total, row) => total + row.emptyDayCount,
        0,
      ),
    },
  };
};

export const findUniqueCurrentAcademicYear = (
  options: TahunAjaranOption[],
): TahunAjaranOption | null => findUniqueActiveAcademicYear(options);

export const getApiErrorMessage = (
  error: unknown,
  fallback: string,
): string => {
  const message = (
    error as { response?: { data?: { message?: unknown } } }
  )?.response?.data?.message;
  if (typeof message === 'string' && message.trim()) return message;
  if (Array.isArray(message) && typeof message[0] === 'string') {
    return message[0];
  }
  return fallback;
};

export const escapeHtml = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
