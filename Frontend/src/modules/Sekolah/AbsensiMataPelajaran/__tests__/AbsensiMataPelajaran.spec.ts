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
vi.mock('@/service/sekolah/jadwal_mata_pelajaran', () => ({
  jadwalMataPelajaranService: {
    getAttendanceOptions: vi.fn().mockResolvedValue({ data: { items: [] } }),
  },
}));
vi.mock('@/service/sekolah/siswa', () => ({
  siswaService: {
    getAll: vi.fn().mockResolvedValue({ data: { list: [] } }),
  },
}));

import { absensiSiswaService } from '@/service/sekolah/absensi_siswa';
import { tahunAjaranService } from '@/service/sekolah/tahun_ajaran';
import { tabComponents } from '@/views/sekolah/components/registry/tabComponents';
import AbsensiMataPelajaran from '../AbsensiMataPelajaran.vue';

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

const subjectResponse = {
  data: {
    list: [
      {
        record_key: 'mata_pelajaran:31',
        category: 'mata_pelajaran',
        id: 31,
        presensi_date: '2026-11-21',
        siswa: { id: 81, name: 'Siti Aminah', nis: '081' },
        subjectSchedule: {
          start_time: '08:00',
          end_time: '09:30',
          subject: { name: 'Matematika' },
          pegawai: { name: 'Guru Jadwal', photo: null },
          tahunAjaran: {
            id: 4,
            name: '2026/2027',
            start_date: '2026-07-01',
            end_date: '2027-06-30',
          },
        },
        status: 'HADIR',
        scanned_time: '08:05',
        scanned_time_available: true,
        recorded_by: { id: 7, name: 'Guru Pencatat' },
      },
    ],
    total: 1,
    page: 1,
    limit: 10,
    category: 'mata_pelajaran',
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

describe('AbsensiMataPelajaran history', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  beforeEach(() => {
    vi.clearAllMocks();
    attendanceMock.getAll.mockResolvedValue(subjectResponse);
    attendanceMock.delete.mockResolvedValue({ message: 'deleted' });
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
    app = createApp(AbsensiMataPelajaran);
    app.mount(host);
    await settlePromises();
  }

  it('reads only subject history and keeps subject mutation controls', async () => {
    expect(tabComponents).toHaveProperty('riwayat_absensi_mata_pelajaran');
    await mountPage();

    expect(attendanceMock.getAll).toHaveBeenCalledWith(
      '',
      10,
      1,
      expect.objectContaining({ category: 'mata_pelajaran', tahunAjaranId: null }),
    );
    expect(attendanceMock.getGeneralHistory).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain('Absensi Mata Pelajaran');
    expect(document.body.textContent).toContain('Riwayat Absensi Mata Pelajaran');
    expect(document.body.textContent).toContain('Matematika');
    expect(document.body.textContent).toContain('Guru Jadwal');
    expect(document.body.textContent).toContain('Tambah Absensi');
    expect(document.querySelector('#general-attendance-history-month')).toBeNull();
    expect(
      document.querySelector<HTMLButtonElement>('button[title="Hapus Absensi Mata Pelajaran"]'),
    ).not.toBeNull();
  });

  it('forwards month and academic-year filters with the subject category', async () => {
    await mountPage();
    const month = document.querySelector<HTMLInputElement>('#subject-attendance-history-month')!;
    month.value = '2026-10';
    month.dispatchEvent(new Event('input', { bubbles: true }));
    month.dispatchEvent(new Event('change', { bubbles: true }));
    await settlePromises();

    const year = document.querySelector<HTMLSelectElement>('#subject-attendance-history-year')!;
    year.value = '3';
    year.dispatchEvent(new Event('change', { bubbles: true }));
    await settlePromises();

    expect(attendanceMock.getAll).toHaveBeenLastCalledWith(
      '',
      10,
      1,
      expect.objectContaining({
        category: 'mata_pelajaran',
        month: '2026-10',
        tahunAjaranId: 3,
      }),
    );
  });

  it('keeps add and delete actions in the subject area', async () => {
    await mountPage();
    const addButton = Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(
      (button) => button.textContent?.trim() === 'Tambah Absensi',
    );
    expect(addButton).toBeTruthy();
    addButton!.click();
    await settlePromises();
    expect(document.body.textContent).toContain('Tambah Absensi Mata Pelajaran');

    const deleteButton = document.querySelector<HTMLButtonElement>(
      'button[title="Hapus Absensi Mata Pelajaran"]',
    );
    expect(deleteButton).not.toBeNull();
    deleteButton!.click();
    await settlePromises();
    const confirmButton = Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(
      (button) => button.textContent?.trim() === 'Hapus',
    );
    expect(confirmButton).toBeTruthy();
    confirmButton!.click();
    await settlePromises();
    expect(attendanceMock.delete).toHaveBeenCalledWith(31);
  });

  it('clears old rows when a subject request fails', async () => {
    await mountPage();
    attendanceMock.getAll.mockRejectedValueOnce(new Error('network'));
    const month = document.querySelector<HTMLInputElement>('#subject-attendance-history-month')!;
    month.value = '2026-10';
    month.dispatchEvent(new Event('input', { bubbles: true }));
    month.dispatchEvent(new Event('change', { bubbles: true }));
    await settlePromises();

    expect(document.body.textContent).toContain('Riwayat absensi mata pelajaran gagal dimuat');
    expect(document.body.textContent).not.toContain('Siti Aminah');
  });

  it('renders 47 pages as a bounded pager and fetches the selected page once', async () => {
    attendanceMock.getAll.mockResolvedValue({
      data: {
        ...subjectResponse.data,
        total: 461,
      },
    });
    await mountPage();

    const desktop = document.querySelector<HTMLElement>('[data-pagination-desktop]');
    expect(desktop).not.toBeNull();
    expect(
      Array.from(desktop!.querySelectorAll<HTMLButtonElement>('.pagination-page')).map((button) =>
        button.textContent?.trim(),
      ),
    ).toEqual(['1', '2', '3', '4', '5', '47']);
    expect(desktop!.querySelectorAll('.pagination-ellipsis')).toHaveLength(1);
    expect(document.querySelector('.pagination-summary')?.textContent).toContain('461');

    const callsBeforeNavigation = attendanceMock.getAll.mock.calls.length;
    const page2 = Array.from(desktop!.querySelectorAll<HTMLButtonElement>('button')).find(
      (button) => button.getAttribute('aria-label') === 'Halaman 2',
    );
    page2?.click();
    await settlePromises();

    expect(attendanceMock.getAll).toHaveBeenCalledTimes(callsBeforeNavigation + 1);
    expect(attendanceMock.getAll).toHaveBeenLastCalledWith(
      '',
      10,
      2,
      expect.objectContaining({ category: 'mata_pelajaran' }),
    );
  });
});
