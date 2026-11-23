import { createApp, nextTick, type App } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/service/sekolah/absensi_siswa', () => ({
  absensiSiswaService: {
    getAll: vi.fn(),
    getGeneralHistory: vi.fn(),
    delete: vi.fn(),
  },
}));
vi.mock('@/service/sekolah/tahun_ajaran', () => ({
  tahunAjaranService: { getAllOption: vi.fn() },
}));

import { absensiSiswaService } from '@/service/sekolah/absensi_siswa';
import { tahunAjaranService } from '@/service/sekolah/tahun_ajaran';
import AbsensiSiswa from '../AbsensiSiswa.vue';

const attendanceMock = absensiSiswaService as unknown as {
  getAll: ReturnType<typeof vi.fn>;
  getGeneralHistory: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
};
const yearMock = tahunAjaranService as unknown as {
  getAllOption: ReturnType<typeof vi.fn>;
};

async function settlePromises() {
  for (let index = 0; index < 10; index += 1) {
    await Promise.resolve();
  }
  await nextTick();
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

const generalResponse = {
  data: {
    list: [
      {
        record_key: 'umum:31',
        category: 'umum',
        id: 31,
        presensi_date: '2026-11-21',
        siswa: { id: 82, name: 'Rizky Pratama', nis: '082' },
        jenis_absensi_umum: { id: 21, name: 'Apel Pagi' },
        tahun_ajaran: {
          id: 4,
          name: '2026/2027',
          start_date: '2026-07-01',
          end_date: '2027-06-30',
        },
        status: 'HADIR',
        scanned_time: '07:15',
        scanned_time_available: true,
        recorded_by: { id: 8, name: 'Piket Sekolah' },
        class_at_scan: {
          available: true,
          name: 'Kelas Lama',
          display_name: 'Kelas Lama',
        },
        current_kelas: { id: 9, name: 'Kelas Baru' },
      },
    ],
    total: 1,
    page: 1,
    limit: 10,
    category: 'umum',
    month: '2026-11',
    tahun_ajaran_id: null,
    summary: {
      total_records: 1,
      hadir: 1,
      izin: 0,
      sakit: 0,
      alpha: 0,
      present_percentage: 100,
      percentage_denominator: 'saved_attendance_record',
      label: 'Hadir dari catatan tersimpan',
      explanation: 'Siswa yang belum tercatat tidak termasuk perhitungan.',
    },
  },
};

describe('AbsensiSiswa general history', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  beforeEach(() => {
    vi.clearAllMocks();
    attendanceMock.getGeneralHistory.mockResolvedValue(generalResponse);
    yearMock.getAllOption.mockResolvedValue({
      data: {
        list: [
          {
            id: 4,
            name: '2026/2027',
            start_date: '2026-07-01',
            end_date: '2027-06-30',
            active: true,
            is_current: true,
          },
          {
            id: 3,
            name: '2025/2026',
            start_date: '2025-07-01',
            end_date: '2026-06-30',
            active: false,
            is_current: false,
          },
        ],
      },
    });
  });

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
    document.body.innerHTML = '';
  });

  async function mountPage() {
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(AbsensiSiswa);
    app.mount(host);
    await settlePromises();
  }

  it('only reads general history and does not expose subject controls', async () => {
    await mountPage();

    expect(attendanceMock.getGeneralHistory).toHaveBeenCalledWith(
      '',
      10,
      1,
      expect.objectContaining({ tahunAjaranId: null }),
    );
    expect(attendanceMock.getAll).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain('Riwayat Absensi Umum');
    expect(document.body.textContent).toContain('Apel Pagi');
    expect(document.body.textContent).toContain('Kelas Lama');
    expect(document.body.textContent).toContain('Kelas saat ini: Kelas Baru');
    expect(document.body.textContent).toContain('Piket Sekolah');
    expect(document.body.textContent).not.toContain('Tambah Absensi');
    expect(document.querySelector('#absensi-category-general')).toBeNull();
    expect(document.querySelector('#absensi-category-subject')).toBeNull();
  });

  it('forwards month and academic-year filters from page one', async () => {
    await mountPage();
    const month = document.querySelector<HTMLInputElement>('#general-attendance-history-month')!;
    month.value = '2026-10';
    month.dispatchEvent(new Event('input', { bubbles: true }));
    month.dispatchEvent(new Event('change', { bubbles: true }));
    await settlePromises();

    const year = document.querySelector<HTMLSelectElement>('#general-attendance-history-year')!;
    year.value = '3';
    year.dispatchEvent(new Event('change', { bubbles: true }));
    await settlePromises();

    expect(attendanceMock.getGeneralHistory).toHaveBeenLastCalledWith(
      '',
      10,
      1,
      expect.objectContaining({ month: '2026-10', tahunAjaranId: 3 }),
    );
    expect(document.body.textContent).toContain('2025/2026');
  });

  it('clears failed rows and ignores a stale year response', async () => {
    const stale = deferred<typeof generalResponse>();
    const latest = deferred<typeof generalResponse>();
    attendanceMock.getGeneralHistory.mockImplementation((_search, _limit, _page, filters) =>
      filters?.tahunAjaranId == null ? stale.promise : latest.promise,
    );
    await mountPage();
    const year = document.querySelector<HTMLSelectElement>('#general-attendance-history-year')!;
    year.value = '3';
    year.dispatchEvent(new Event('change', { bubbles: true }));
    await settlePromises();

    latest.resolve({
      data: {
        ...generalResponse.data,
        list: [
          {
            ...generalResponse.data.list[0],
            id: 41,
            record_key: 'umum:41',
            siswa: { id: 83, name: 'Respons Terbaru', nis: '083' },
          },
        ],
      },
    });
    await settlePromises();
    stale.resolve({
      data: {
        ...generalResponse.data,
        list: [
          {
            ...generalResponse.data.list[0],
            id: 42,
            record_key: 'umum:42',
            siswa: { id: 84, name: 'Respons Usang', nis: '084' },
          },
        ],
      },
    });
    await settlePromises();

    expect(document.body.textContent).toContain('Respons Terbaru');
    expect(document.body.textContent).not.toContain('Respons Usang');

    attendanceMock.getGeneralHistory.mockRejectedValueOnce(new Error('network'));
    year.value = '';
    year.dispatchEvent(new Event('change', { bubbles: true }));
    await settlePromises();
    expect(document.body.textContent).toContain('Riwayat absensi umum gagal dimuat');
    expect(document.body.textContent).not.toContain('Respons Terbaru');
  });
});
