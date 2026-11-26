import { describe, expect, it, vi } from 'vitest';
import {
  chunkKartuSiswaPrintIds,
  formatTanggalLahir,
  KARTU_SISWA_PRINT_DATA_BATCH_SIZE,
  loadKartuSiswaPrintDataInBatches,
  paginateKartuSiswa,
  KARTU_SISWA_PRINT_SCALE,
} from '../printKartuSiswa';

describe('print card pagination', () => {
  it.each([
    [0, 0],
    [1, 1],
    [8, 1],
    [9, 2],
    [17, 3],
  ])('maps %i students to %i pages', (studentCount, expectedPages) => {
    const students = Array.from({ length: studentCount }, (_, index) => ({
      id: index + 1,
    }));

    const pages = paginateKartuSiswa(students);

    expect(pages).toHaveLength(expectedPages);
    expect(pages.flat().map((student) => student.id)).toEqual(
      students.map((student) => student.id),
    );
    expect(new Set(pages.flat().map((student) => student.id)).size).toBe(studentCount);
    expect(pages.some((page) => page.length === 0)).toBe(false);
  });

  it('uses the physical card ratio and Indonesian date without timezone shifts', () => {
    expect(KARTU_SISWA_PRINT_SCALE).toBeCloseTo(85.6 / (648 / 3.7795275591), 8);
    expect(formatTanggalLahir('2010-05-14T00:00:00.000Z')).toBe('14 Mei 2010');
    expect(formatTanggalLahir(null)).toBe('');
  });

  it('loads selections above the backend request limit in ordered batches', async () => {
    const ids = Array.from({ length: 501 }, (_, index) => index + 1);
    const batches = chunkKartuSiswaPrintIds(ids);
    const loader = vi.fn(async (batch: readonly number[]) =>
      batch.map((id) => ({ id })),
    );

    const result = await loadKartuSiswaPrintDataInBatches(ids, loader);

    expect(batches.map((batch) => batch.length)).toEqual([
      KARTU_SISWA_PRINT_DATA_BATCH_SIZE,
      1,
    ]);
    expect(loader).toHaveBeenCalledTimes(2);
    expect(loader.mock.calls.map(([batch]) => batch.length)).toEqual([500, 1]);
    expect(result?.map((student) => student.id)).toEqual(ids);
  });

  it('rejects the whole preparation when any later batch fails', async () => {
    const ids = Array.from({ length: 501 }, (_, index) => index + 1);
    const loader = vi.fn(async (batch: readonly number[]) => {
      if (batch[0] === 501) throw new Error('batch kedua gagal');
      return batch.map((id) => ({ id }));
    });

    await expect(loadKartuSiswaPrintDataInBatches(ids, loader)).rejects.toThrow(
      'batch kedua gagal',
    );
    expect(loader).toHaveBeenCalledTimes(2);
  });
});
