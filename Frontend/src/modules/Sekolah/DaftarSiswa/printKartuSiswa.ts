import type { KartuSiswaAsset } from './pengaturanKartuSiswa';

export const KARTU_SISWA_CARDS_PER_PAGE = 8;
export const KARTU_SISWA_PRINT_WIDTH_MM = 85.6;
export const KARTU_SISWA_PRINT_HEIGHT_MM = 53.9;
export const KARTU_SISWA_PRINT_GAP_MM = 4;
export const KARTU_SISWA_PRINT_MARGIN_MM = 10;
export const KARTU_SISWA_PRINT_SCALE = KARTU_SISWA_PRINT_WIDTH_MM / (648 / 3.7795275591);
export const KARTU_SISWA_PRINT_DATA_BATCH_SIZE = 500;

export interface KartuSiswaPrintAssets extends Record<KartuSiswaAsset, string | null> {
  logo: string | null;
}

const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function paginateKartuSiswa<T>(
  items: readonly T[],
  perPage = KARTU_SISWA_CARDS_PER_PAGE,
): T[][] {
  if (perPage < 1) return [];
  const pages: T[][] = [];
  for (let index = 0; index < items.length; index += perPage) {
    pages.push(items.slice(index, index + perPage));
  }
  return pages;
}

export function chunkKartuSiswaPrintIds(
  ids: readonly number[],
  batchSize = KARTU_SISWA_PRINT_DATA_BATCH_SIZE,
): number[][] {
  if (!Number.isInteger(batchSize) || batchSize < 1) {
    throw new Error('Ukuran batch cetak kartu harus berupa bilangan bulat positif.');
  }
  const uniqueIds = [...new Set(ids)];
  const batches: number[][] = [];
  for (let index = 0; index < uniqueIds.length; index += batchSize) {
    batches.push(uniqueIds.slice(index, index + batchSize));
  }
  return batches;
}

export async function loadKartuSiswaPrintDataInBatches<T>(
  ids: readonly number[],
  loadBatch: (batch: readonly number[], batchIndex: number) => Promise<T[]>,
  options: {
    batchSize?: number;
    isCurrent?: () => boolean;
  } = {},
): Promise<T[] | null> {
  const batches = chunkKartuSiswaPrintIds(ids, options.batchSize);
  const result: T[] = [];

  for (const [batchIndex, batch] of batches.entries()) {
    if (options.isCurrent && !options.isCurrent()) return null;
    const batchResult = await loadBatch(batch, batchIndex);
    if (options.isCurrent && !options.isCurrent()) return null;
    result.push(...batchResult);
  }

  return result;
}

export function formatTanggalLahir(value: string | null | undefined): string {
  if (!value) return '';
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!dateOnly) return value;
  const year = Number(dateOnly[1]);
  const month = Number(dateOnly[2]);
  const day = Number(dateOnly[3]);
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return '';
  return `${day} ${INDONESIAN_MONTHS[month - 1]} ${year}`;
}
