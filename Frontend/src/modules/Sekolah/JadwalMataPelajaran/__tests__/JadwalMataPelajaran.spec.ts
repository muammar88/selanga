import { createApp, nextTick, type App } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import JadwalMataPelajaran from '../JadwalMataPelajaran.vue';

vi.mock('@/service/sekolah/tahun_ajaran', () => ({
  tahunAjaranService: { getAllOption: vi.fn() },
}));
vi.mock('@/service/sekolah/daftar_kelas', () => ({
  daftarKelasService: { getOptions: vi.fn() },
}));
vi.mock('@/service/sekolah/jadwal_mata_pelajaran', () => ({
  jadwalMataPelajaranService: {
    getAll: vi.fn(),
    delete: vi.fn(),
    assignAcademicYear: vi.fn(),
    getDaySummary: vi.fn(),
    create: vi.fn(),
  },
}));
vi.mock('@/service/sekolah/mata_pelajaran', () => ({
  mataPelajaranService: { getOptions: vi.fn() },
}));
vi.mock('@/service/sekolah/pegawai', () => ({
  pegawaiService: { getOptions: vi.fn() },
}));
vi.mock('@/service/sekolah/daftar_ruangan', () => ({
  daftarRuanganService: { getOptions: vi.fn() },
}));

import { daftarKelasService } from '@/service/sekolah/daftar_kelas';
import { jadwalMataPelajaranService } from '@/service/sekolah/jadwal_mata_pelajaran';
import { tahunAjaranService } from '@/service/sekolah/tahun_ajaran';
import { daftarRuanganService } from '@/service/sekolah/daftar_ruangan';
import { mataPelajaranService } from '@/service/sekolah/mata_pelajaran';
import { pegawaiService } from '@/service/sekolah/pegawai';

const yearMock = tahunAjaranService as unknown as {
  getAllOption: ReturnType<typeof vi.fn>;
};
const classMock = daftarKelasService as unknown as {
  getOptions: ReturnType<typeof vi.fn>;
};
const scheduleMock = jadwalMataPelajaranService as unknown as {
  getAll: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
  assignAcademicYear: ReturnType<typeof vi.fn>;
  getDaySummary: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
};
const subjectMock = mataPelajaranService as unknown as {
  getOptions: ReturnType<typeof vi.fn>;
};
const teacherMock = pegawaiService as unknown as {
  getOptions: ReturnType<typeof vi.fn>;
};
const roomMock = daftarRuanganService as unknown as {
  getOptions: ReturnType<typeof vi.fn>;
};

async function settlePromises() {
  for (let index = 0; index < 8; index += 1) {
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

describe('JadwalMataPelajaran view', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.removeItem('user-role');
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
            id: 5,
            name: '2027/2028',
            start_date: '2027-07-01',
            end_date: '2028-06-30',
            active: false,
            is_current: false,
          },
        ],
        current_count: 1,
      },
    });
    classMock.getOptions.mockResolvedValue({
      data: [
        { id: 10, name: 'Pra-Kelas', level: 0 },
        { id: 7, name: 'X IPA 1', level: 10 },
        { id: 8, name: 'XI IPA 1', level: 11 },
        { id: 9, name: 'XI IPA 2', level: 11 },
      ],
    });
    scheduleMock.getAll.mockImplementation(async (_search, _limit, _page, filters) => ({
      data: {
        list:
          filters?.belum_tahun_ajaran
            ? []
            : [
                {
                  id: 12,
                  tahun_ajaran_id: 4,
                  subject_id: 1,
                  pegawai_id: 2,
                  kelas_id: 7,
                  room_id: 3,
                  day: 'senin',
                  start_time: '08:00',
                  end_time: '09:30',
                  subject: { name: 'Matematika' },
                  pegawai: { name: 'Guru Satu' },
                  kelas: { name: 'X IPA 1' },
                  room: { name: 'Ruang 1' },
                },
              ],
        total: filters?.belum_tahun_ajaran ? 2 : 1,
      },
    }));
    scheduleMock.getDaySummary.mockResolvedValue({
      data: {
        tahun_ajaran_id: 4,
        classes: [
          { id: 10, name: 'Pra-Kelas', level: 0 },
          { id: 7, name: 'X IPA 1', level: 10 },
          { id: 8, name: 'XI IPA 1', level: 11 },
        ],
        counts: [
          { kelas_id: 7, day: 'senin', count: 2 },
          { kelas_id: 7, day: 'selasa', count: 1 },
          { kelas_id: 8, day: 'senin', count: 1 },
          { kelas_id: 8, day: 'selasa', count: 1 },
        ],
      },
    });
    subjectMock.getOptions.mockResolvedValue({
      data: [{ id: 1, name: 'Matematika' }],
    });
    teacherMock.getOptions.mockResolvedValue({
      data: [{ id: 2, name: 'Guru Satu', photo: null }],
    });
    roomMock.getOptions.mockResolvedValue({
      data: [{ id: 3, name: 'Ruang 1' }],
    });
  });

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
    document.body.innerHTML = '';
  });

  async function choose(fieldId: string, optionLabel: string) {
    const field = document.querySelector<HTMLElement>(`#${fieldId}`);
    expect(field).not.toBeNull();
    field!.querySelector<HTMLElement>('div')!.click();
    await nextTick();
    const normalizeLabel = (label: string) =>
      label.trim().replace(/\s+\(Aktif\)$/, '');
    const option = Array.from(
      document.querySelectorAll<HTMLElement>('.max-h-48 > div'),
    ).find(
      (item) =>
        normalizeLabel(item.textContent ?? '') ===
        normalizeLabel(optionLabel),
    );
    expect(option, `Option ${optionLabel} should exist`).not.toBeUndefined();
    option!.click();
    await settlePromises();
  }

  async function optionLabels(fieldId: string) {
    const field = document.querySelector<HTMLElement>(`#${fieldId}`);
    expect(field).not.toBeNull();
    field!.querySelector<HTMLElement>('div')!.click();
    await nextTick();
    const labels = Array.from(
      document.querySelectorAll<HTMLElement>('.max-h-48 > div'),
    ).map((item) => item.textContent?.trim() ?? '');
    document.body.click();
    await nextTick();
    return labels;
  }

  it('waits for year, class, and a specific day before loading schedules', async () => {
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(JadwalMataPelajaran);
    app.mount(host);
    await settlePromises();

    expect(document.body.textContent).toContain('2026/2027');
    expect(document.body.textContent).toContain(
      'Pilih tahun ajaran dan kelas untuk mulai melihat jadwal.',
    );
    expect(scheduleMock.getAll).toHaveBeenCalledTimes(1);
    expect(scheduleMock.getAll).toHaveBeenCalledWith('', 1, 1, {
      belum_tahun_ajaran: true,
    });

    await choose('jadwal-filter-level', 'Semua Level');
    await choose('jadwal-filter-kelas', 'X IPA 1');

    expect(scheduleMock.getAll).toHaveBeenCalledTimes(1);
    expect(document.body.textContent).toContain('Pilih hari terlebih dahulu');
    await choose('jadwal-filter-hari', 'Senin');
    expect(scheduleMock.getAll).toHaveBeenLastCalledWith('', 10, 1, {
      tahun_ajaran_id: 4,
      kelas_id: 7,
      day: 'senin',
    });
    expect(document.body.textContent).toContain('Matematika');
    expect(
      Array.from(document.querySelectorAll('table thead th')).map((header) =>
        header.textContent?.trim(),
      )[0],
    ).toBe('Waktu');

    await choose('jadwal-filter-tahun-ajaran', '2027/2028');

    expect(document.body.textContent).toContain(
      'Pilih tahun ajaran dan kelas untuk mulai melihat jadwal.',
    );
    expect(
      scheduleMock.getAll.mock.calls.filter(
        ([, , , filters]) =>
          filters?.tahun_ajaran_id && !filters?.belum_tahun_ajaran,
      ),
    ).toHaveLength(1);
  });

  it('marks the active academic year in schedule and summary filters', async () => {
    localStorage.setItem('user-role', 'admin');
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(JadwalMataPelajaran);
    app.mount(host);
    await settlePromises();

    expect(await optionLabels('jadwal-filter-tahun-ajaran')).toEqual([
      '2026/2027 (Aktif)',
      '2027/2028',
    ]);

    const summaryTab = Array.from(
      document.querySelectorAll<HTMLButtonElement>('button'),
    ).find((button) => button.textContent?.includes('Rekap Hari Kosong'));
    summaryTab!.click();
    await settlePromises();

    expect(await optionLabels('rekap-tahun-ajaran')).toEqual([
      '2026/2027 (Aktif)',
      '2027/2028',
    ]);
  });

  it('reveals each dropdown only after its parent is selected and clears descendants', async () => {
    yearMock.getAllOption.mockResolvedValue({
      data: { list: [
        { id: 4, name: '2026/2027', active: false, is_current: false },
        { id: 5, name: '2027/2028', active: false, is_current: false },
      ] },
    });
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(JadwalMataPelajaran);
    app.mount(host);
    await settlePromises();

    expect(document.querySelector('#jadwal-filter-level')).toBeNull();
    expect(document.querySelector('#jadwal-filter-kelas')).toBeNull();
    expect(document.querySelector('#jadwal-filter-hari')).toBeNull();
    await choose('jadwal-filter-tahun-ajaran', '2026/2027');
    expect(document.querySelector('#jadwal-filter-level')).not.toBeNull();
    expect(document.querySelector('#jadwal-filter-kelas')).toBeNull();
    await choose('jadwal-filter-level', 'Level 10');
    expect(document.querySelector('#jadwal-filter-kelas')).not.toBeNull();
    expect(document.querySelector('#jadwal-filter-hari')).toBeNull();
    await choose('jadwal-filter-kelas', 'X IPA 1');
    expect(document.querySelector('#jadwal-filter-hari')).not.toBeNull();
    await choose('jadwal-filter-hari', 'Senin');

    await choose('jadwal-filter-level', 'Level 11');
    expect(document.querySelector('#jadwal-filter-hari')).toBeNull();
    await choose('jadwal-filter-kelas', 'XI IPA 1');
    expect(document.querySelector('#jadwal-filter-hari')).not.toBeNull();
    await choose('jadwal-filter-hari', 'Selasa');
    expect(scheduleMock.getAll).toHaveBeenLastCalledWith('', 10, 1, {
      tahun_ajaran_id: 4, kelas_id: 8, day: 'selasa',
    });
    await choose('jadwal-filter-tahun-ajaran', '2027/2028');
    expect(document.querySelector('#jadwal-filter-kelas')).toBeNull();
    expect(document.querySelector('#jadwal-filter-hari')).toBeNull();
    expect(document.body.textContent).not.toContain('Matematika');
  });

  it('resets the day and fetches once when switching classes', async () => {
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(JadwalMataPelajaran);
    app.mount(host);
    await settlePromises();
    await choose('jadwal-filter-level', 'Semua Level');
    await choose('jadwal-filter-kelas', 'X IPA 1');
    await choose('jadwal-filter-hari', 'Senin');
    scheduleMock.getAll.mockClear();
    await choose('jadwal-filter-kelas', 'XI IPA 1');
    expect(scheduleMock.getAll).toHaveBeenCalledTimes(0);
    expect(
      document.querySelector('#jadwal-filter-hari')?.textContent,
    ).toContain('Semua Hari');
    await choose('jadwal-filter-hari', 'Senin');
    expect(scheduleMock.getAll).toHaveBeenCalledTimes(1);
    expect(scheduleMock.getAll).toHaveBeenLastCalledWith('', 10, 1, {
      tahun_ajaran_id: 4, kelas_id: 8, day: 'senin',
    });
  });

  it('exposes a separate legacy mode with an explicit count', async () => {
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(JadwalMataPelajaran);
    app.mount(host);
    await settlePromises();

    const legacyTab = Array.from(
      document.querySelectorAll<HTMLButtonElement>('button'),
    ).find((button) =>
      button.textContent?.includes('Belum ditetapkan tahun ajaran'),
    );
    expect(legacyTab?.textContent).toContain('(2)');
    legacyTab!.click();
    await settlePromises();

    expect(scheduleMock.getAll).toHaveBeenLastCalledWith('', 10, 1, {
      belum_tahun_ajaran: true,
    });
    expect(document.body.textContent).toContain(
      'Jadwal lama tidak ditebak tahunnya oleh sistem',
    );
  });

  it('shows the admin summary and opens a clicked empty cell in normal context', async () => {
    localStorage.setItem('user-role', 'admin');
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(JadwalMataPelajaran);
    app.mount(host);
    await settlePromises();

    const summaryTab = Array.from(
      document.querySelectorAll<HTMLButtonElement>('button'),
    ).find((button) => button.textContent?.includes('Rekap Hari Kosong'));
    expect(summaryTab).not.toBeUndefined();
    summaryTab!.click();
    await settlePromises();

    expect(scheduleMock.getDaySummary).toHaveBeenCalledWith(4);
    expect(document.body.textContent).toContain('Kelas diperiksa');
    expect(document.body.textContent).toContain('Pasangan kelas-hari kosong');
    expect(document.querySelector('tr[class*="border-t"]')?.textContent).toContain(
      'Pra-Kelas',
    );

    const emptyCell = document.querySelector<HTMLButtonElement>(
      'button[aria-label*="Pra-Kelas, Senin, Kosong"]',
    );
    expect(emptyCell).not.toBeNull();
    emptyCell!.click();
    await settlePromises();

    expect(scheduleMock.getAll).toHaveBeenLastCalledWith('', 10, 1, {
      tahun_ajaran_id: 4,
      kelas_id: 10,
      day: 'senin',
    });
    expect(document.body.textContent).toContain('Jadwal Tahun Ajaran');
  });

  it('hides the summary control from employees', async () => {
    localStorage.setItem('user-role', 'pegawai');
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(JadwalMataPelajaran);
    app.mount(host);
    await settlePromises();

    expect(document.body.textContent).not.toContain('Rekap Hari Kosong');
  });

  it('keeps the page level context and prioritizes the class-search empty message', async () => {
    localStorage.setItem('user-role', 'admin');
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(JadwalMataPelajaran);
    app.mount(host);
    await settlePromises();
    await choose('jadwal-filter-level', 'Level 10');

    const summaryTab = Array.from(
      document.querySelectorAll<HTMLButtonElement>('button'),
    ).find((button) => button.textContent?.includes('Rekap Hari Kosong'));
    summaryTab!.click();
    await settlePromises();

    expect(document.body.textContent).toContain('X IPA 1');
    expect(document.body.textContent).not.toContain('XI IPA 1');
    const search = document.querySelector<HTMLInputElement>(
      'input[placeholder="Cari kelas..."]',
    );
    search!.value = 'tidak-ada';
    search!.dispatchEvent(new Event('input', { bubbles: true }));
    await settlePromises();
    expect(document.body.textContent).toContain(
      'Tidak ada kelas yang cocok dengan pencarian.',
    );
  });

  it('uses pre-toggle results when search matches a fully occupied class', async () => {
    localStorage.setItem('user-role', 'admin');
    scheduleMock.getDaySummary.mockResolvedValueOnce({
      data: {
        tahun_ajaran_id: 4,
        classes: [{ id: 8, name: 'XI IPA 1', level: 11 }],
        counts: ['senin', 'selasa', 'rabu', 'kamis', 'jumat'].map((day) => ({
          kelas_id: 8,
          day,
          count: 1,
        })),
      },
    });
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(JadwalMataPelajaran);
    app.mount(host);
    await settlePromises();
    const summaryTab = Array.from(
      document.querySelectorAll<HTMLButtonElement>('button'),
    ).find((button) => button.textContent?.includes('Rekap Hari Kosong'));
    summaryTab!.click();
    await settlePromises();
    const search = document.querySelector<HTMLInputElement>(
      'input[placeholder="Cari kelas..."]',
    );
    search!.value = 'XI IPA 1';
    search!.dispatchEvent(new Event('input', { bubbles: true }));
    await settlePromises();

    expect(document.body.textContent).toContain(
      'Semua kelas yang cocok dengan filter sudah memiliki jadwal pada hari yang diperiksa.',
    );
    expect(document.body.textContent).not.toContain(
      'Tidak ada kelas yang cocok dengan pencarian.',
    );
  });

  it('handles day toggles, zero selected days, pagination, and request failure', async () => {
    localStorage.setItem('user-role', 'admin');
    scheduleMock.getDaySummary.mockResolvedValueOnce({
      data: {
        tahun_ajaran_id: 4,
        classes: Array.from({ length: 15 }, (_, index) => ({
          id: index + 1,
          name: `Kelas ${String(index + 1).padStart(2, '0')}`,
          level: 10,
        })),
        counts: [],
      },
    });
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(JadwalMataPelajaran);
    app.mount(host);
    await settlePromises();
    const summaryTab = Array.from(
      document.querySelectorAll<HTMLButtonElement>('button'),
    ).find((button) => button.textContent?.includes('Rekap Hari Kosong'));
    summaryTab!.click();
    await settlePromises();

    const sabtu = Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
      .find((button) => button.textContent?.trim() === 'Sabtu');
    sabtu!.click();
    await settlePromises();
    expect(document.body.textContent).toContain('Sabtu');

    const next = Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
      .find((button) => button.textContent?.trim() === 'Next');
    next!.click();
    await settlePromises();
    expect(document.body.textContent).toContain('Kelas 15');

    for (const day of ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']) {
      Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
        .find((button) => button.textContent?.trim() === day)!
        .click();
      await settlePromises();
    }
    expect(document.body.textContent).toContain(
      'Pilih minimal satu hari yang akan diperiksa.',
    );

    scheduleMock.getDaySummary.mockRejectedValueOnce(new Error('network'));
    Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
      .find((button) => button.textContent?.trim() === 'Senin')!
      .click();
    await settlePromises();
    const normalTab = Array.from(
      document.querySelectorAll<HTMLButtonElement>('button'),
    ).find((button) => button.textContent?.includes('Jadwal Tahun Ajaran'));
    normalTab!.click();
    await settlePromises();
    summaryTab!.click();
    await settlePromises();
    expect(document.body.textContent).toContain('Coba lagi');
  });

  it('ignores a stale summary response after the academic year changes', async () => {
    localStorage.setItem('user-role', 'admin');
    const stale = deferred<any>();
    const newer = deferred<any>();
    scheduleMock.getDaySummary.mockImplementation(
      (yearId: number) =>
        yearId === 4 ? stale.promise : newer.promise,
    );
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(JadwalMataPelajaran);
    app.mount(host);
    await settlePromises();
    const summaryTab = Array.from(
      document.querySelectorAll<HTMLButtonElement>('button'),
    ).find((button) => button.textContent?.includes('Rekap Hari Kosong'));
    summaryTab!.click();
    await settlePromises();
    await choose('rekap-tahun-ajaran', '2027/2028');

    newer.resolve({
      data: {
        tahun_ajaran_id: 5,
        classes: [{ id: 20, name: 'Kelas Tahun Baru', level: 10 }],
        counts: [],
      },
    });
    await settlePromises();
    stale.resolve({
      data: {
        tahun_ajaran_id: 4,
        classes: [{ id: 21, name: 'Kelas Tahun Lama', level: 10 }],
        counts: [],
      },
    });
    await settlePromises();

    expect(document.body.textContent).toContain('Kelas Tahun Baru');
    expect(document.body.textContent).not.toContain('Kelas Tahun Lama');
  });

  it('reloads summary data after a successful CRUD mutation', async () => {
    localStorage.setItem('user-role', 'admin');
    scheduleMock.create.mockResolvedValue({ message: 'Success', data: {} });
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(JadwalMataPelajaran);
    app.mount(host);
    await settlePromises();
    const summaryTab = Array.from(
      document.querySelectorAll<HTMLButtonElement>('button'),
    ).find((button) => button.textContent?.includes('Rekap Hari Kosong'));
    summaryTab!.click();
    await settlePromises();
    expect(scheduleMock.getDaySummary).toHaveBeenCalledTimes(1);
    const normalTab = Array.from(
      document.querySelectorAll<HTMLButtonElement>('button'),
    ).find((button) => button.textContent?.includes('Jadwal Tahun Ajaran'));
    normalTab!.click();
    await settlePromises();
    await choose('jadwal-filter-level', 'Semua Level');
    await choose('jadwal-filter-kelas', 'X IPA 1');
    await choose('jadwal-filter-hari', 'Senin');
    Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
      .find((button) => button.textContent?.includes('Tambah Jadwal Mata Pelajaran'))!
      .click();
    await settlePromises();
    await choose('schedule-subject', 'Matematika');
    await choose('schedule-teacher', 'Guru Satu');
    await choose('schedule-room', 'Ruang 1');
    const start = document.querySelector<HTMLInputElement>('#schedule-start-time')!;
    const end = document.querySelector<HTMLInputElement>('#schedule-end-time')!;
    start.value = '08:00';
    end.value = '09:00';
    start.dispatchEvent(new Event('input', { bubbles: true }));
    end.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector<HTMLFormElement>('#base-modal-form')!.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    await settlePromises();
    summaryTab!.click();
    await settlePromises();
    expect(scheduleMock.getDaySummary).toHaveBeenCalledTimes(2);
  });

  it('requires a specific day and opens the add modal with fixed context only', async () => {
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(JadwalMataPelajaran);
    app.mount(host);
    await settlePromises();

    await choose('jadwal-filter-level', 'Semua Level');
    await choose('jadwal-filter-kelas', 'X IPA 1');
    const addButton = Array.from(
      document.querySelectorAll<HTMLButtonElement>('button'),
    ).find((button) =>
      button.textContent?.includes('Tambah Jadwal Mata Pelajaran'),
    );
    expect(addButton?.disabled).toBe(true);
    expect(document.body.textContent).toContain(
      'Pilih hari terlebih dahulu untuk melihat daftar dan menambah jadwal.',
    );
    addButton!.click();
    await settlePromises();
    expect(document.querySelector('[role="dialog"]')).toBeNull();

    await choose('jadwal-filter-hari', 'Senin');
    expect(addButton?.disabled).toBe(false);
    expect(document.body.textContent).not.toContain(
      'Pilih hari terlebih dahulu untuk melihat daftar dan menambah jadwal.',
    );
    addButton!.click();
    await settlePromises();

    const dialogText = document.querySelector('[role="dialog"]')?.textContent ?? '';
    expect(dialogText).toContain('Tahun Ajaran');
    expect(dialogText).toContain('2026/2027');
    expect(dialogText).toContain('Level');
    expect(dialogText).toContain('10');
    expect(dialogText).toContain('Kelas');
    expect(dialogText).toContain('X IPA 1');
    expect(dialogText).toContain('Hari');
    expect(dialogText).toContain('Senin');
    expect(document.querySelector('#schedule-day')).toBeNull();
  });

  it('builds sorted unique levels and filters classes without auto-selecting one', async () => {
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(JadwalMataPelajaran);
    app.mount(host);
    await settlePromises();

    expect(await optionLabels('jadwal-filter-level')).toEqual([
      'Semua Level',
      'Level 0',
      'Level 10',
      'Level 11',
    ]);

    await choose('jadwal-filter-level', 'Semua Level');
    await choose('jadwal-filter-kelas', 'X IPA 1');
    const normalCallsBeforeLevel = scheduleMock.getAll.mock.calls.filter(
      ([, , , filters]) => !filters?.belum_tahun_ajaran,
    ).length;
    expect(normalCallsBeforeLevel).toBe(0);

    await choose('jadwal-filter-level', 'Level 10');
    expect(document.querySelector('#jadwal-filter-hari')).toBeNull();
    await choose('jadwal-filter-kelas', 'X IPA 1');
    expect(document.body.textContent).toContain(
      '2026/2027 • Level 10 • X IPA 1 • Semua Hari',
    );
    expect(
      scheduleMock.getAll.mock.calls.filter(
        ([, , , filters]) => !filters?.belum_tahun_ajaran,
      ),
    ).toHaveLength(0);

    await choose('jadwal-filter-hari', 'Senin');
    expect(scheduleMock.getAll).toHaveBeenLastCalledWith('', 10, 1, {
      tahun_ajaran_id: 4,
      kelas_id: 7,
      day: 'senin',
    });

    await choose('jadwal-filter-level', 'Level 11');

    expect(document.body.textContent).toContain(
      'Pilih tahun ajaran dan kelas untuk mulai melihat jadwal.',
    );
    expect(
      scheduleMock.getAll.mock.calls.filter(
        ([, , , filters]) => !filters?.belum_tahun_ajaran,
      ),
    ).toHaveLength(1);
    expect(await optionLabels('jadwal-filter-kelas')).toEqual([
      'XI IPA 1',
      'XI IPA 2',
    ]);

    await choose('jadwal-filter-level', 'Semua Level');
    expect(await optionLabels('jadwal-filter-kelas')).toEqual([
      'Pra-Kelas',
      'X IPA 1',
      'XI IPA 1',
      'XI IPA 2',
    ]);
    expect(document.body.textContent).toContain(
      'Pilih tahun ajaran dan kelas untuk mulai melihat jadwal.',
    );
  });

  it('resets the page, preserves search, and sends the selected day only in normal mode', async () => {
    scheduleMock.getAll.mockImplementation(
      async (_search, _limit, page, filters) => {
        if (filters?.belum_tahun_ajaran) {
          return { data: { list: [], total: 0 } };
        }
        return {
          data: {
            list: Array.from({ length: 10 }, (_, index) => ({
              id: 100 + Number(page) * 10 + index,
              tahun_ajaran_id: 4,
              subject_id: 1,
              pegawai_id: 2,
              kelas_id: 7,
              room_id: 3,
              day: filters?.day ?? 'senin',
              start_time: '08:00',
              end_time: '09:30',
              subject: { name: `Matematika ${page}-${index + 1}` },
              pegawai: { name: 'Guru Satu' },
              kelas: { name: 'X IPA 1' },
              room: { name: 'Ruang 1' },
            })),
            total: 25,
          },
        };
      },
    );
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(JadwalMataPelajaran);
    app.mount(host);
    await settlePromises();

    expect(document.querySelector('#jadwal-filter-hari')).toBeNull();
    expect(
      scheduleMock.getAll.mock.calls.filter(
        ([, , , filters]) => !filters?.belum_tahun_ajaran,
      ),
    ).toHaveLength(0);

    await choose('jadwal-filter-level', 'Semua Level');
    await choose('jadwal-filter-kelas', 'X IPA 1');
    await choose('jadwal-filter-hari', 'Senin');
    const searchInput = document.querySelector<HTMLInputElement>(
      '.base-table-search-input',
    );
    searchInput!.value = 'Mate';
    searchInput!.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 550));
    await settlePromises();

    expect(scheduleMock.getAll).toHaveBeenLastCalledWith('Mate', 10, 1, {
      tahun_ajaran_id: 4,
      kelas_id: 7,
      day: 'senin',
    });

    const nextPageButton = Array.from(
      document.querySelectorAll<HTMLButtonElement>('button'),
    ).find((button) => button.textContent?.trim() === 'Next');
    expect(nextPageButton).not.toBeUndefined();
    nextPageButton!.click();
    await settlePromises();
    expect(scheduleMock.getAll).toHaveBeenLastCalledWith('Mate', 10, 2, {
      tahun_ajaran_id: 4,
      kelas_id: 7,
      day: 'senin',
    });

    await choose('jadwal-filter-hari', 'Selasa');
    expect(scheduleMock.getAll).toHaveBeenLastCalledWith('Mate', 10, 1, {
      tahun_ajaran_id: 4,
      kelas_id: 7,
      day: 'selasa',
    });

    const legacyTab = Array.from(
      document.querySelectorAll<HTMLButtonElement>('button'),
    ).find((button) =>
      button.textContent?.includes('Belum ditetapkan tahun ajaran'),
    );
    legacyTab!.click();
    await settlePromises();
    expect(scheduleMock.getAll).toHaveBeenLastCalledWith('Mate', 10, 1, {
      belum_tahun_ajaran: true,
    });

    const normalTab = Array.from(
      document.querySelectorAll<HTMLButtonElement>('button'),
    ).find((button) =>
      button.textContent?.includes('Jadwal Tahun Ajaran'),
    );
    normalTab!.click();
    await settlePromises();
    expect(scheduleMock.getAll).toHaveBeenLastCalledWith('Mate', 10, 1, {
      tahun_ajaran_id: 4,
      kelas_id: 7,
      day: 'selasa',
    });

    await choose('jadwal-filter-hari', 'Semua Hari');
    expect(scheduleMock.getAll).toHaveBeenLastCalledWith(
      'Mate',
      10,
      1,
      {
        tahun_ajaran_id: 4,
        kelas_id: 7,
        day: 'selasa',
      },
    );
    expect(document.body.textContent).toContain('Pilih hari terlebih dahulu');
    expect(document.body.textContent).not.toContain('Matematika 2-');
  });

  it('ignores a stale response after the day filter changes', async () => {
    const stale = deferred<any>();
    scheduleMock.getAll.mockImplementation(
      async (_search, _limit, _page, filters) => {
        if (filters?.belum_tahun_ajaran) {
          return { data: { list: [], total: 0 } };
        }
        if (filters?.day === 'selasa') {
          return {
            data: {
              list: [
                {
                  id: 22,
                  tahun_ajaran_id: 4,
                  subject_id: 1,
                  pegawai_id: 2,
                  kelas_id: 7,
                  room_id: 3,
                  day: 'selasa',
                  start_time: '10:00',
                  end_time: '11:30',
                  subject: { name: 'Fisika Terbaru' },
                  pegawai: { name: 'Guru Satu' },
                  kelas: { name: 'X IPA 1' },
                  room: { name: 'Ruang 1' },
                },
              ],
              total: 1,
            },
          };
        }
        return stale.promise;
      },
    );
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(JadwalMataPelajaran);
    app.mount(host);
    await settlePromises();

    await choose('jadwal-filter-level', 'Semua Level');
    await choose('jadwal-filter-kelas', 'X IPA 1');
    await choose('jadwal-filter-hari', 'Selasa');
    expect(document.body.textContent).toContain('Fisika Terbaru');

    stale.resolve({
      data: {
        list: [
          {
            id: 23,
            tahun_ajaran_id: 4,
            subject_id: 1,
            pegawai_id: 2,
            kelas_id: 7,
            room_id: 3,
            day: 'senin',
            start_time: '08:00',
            end_time: '09:30',
            subject: { name: 'Respons Lama' },
            pegawai: { name: 'Guru Satu' },
            kelas: { name: 'X IPA 1' },
            room: { name: 'Ruang 1' },
          },
        ],
        total: 1,
      },
    });
    await settlePromises();

    expect(document.body.textContent).toContain('Fisika Terbaru');
    expect(document.body.textContent).not.toContain('Respons Lama');
  });

  it('ignores a pending class response after level change clears the class', async () => {
    const stale = deferred<any>();
    scheduleMock.getAll.mockImplementation(
      async (_search, _limit, _page, filters) => {
        if (filters?.belum_tahun_ajaran) {
          return { data: { list: [], total: 0 } };
        }
        return stale.promise;
      },
    );
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(JadwalMataPelajaran);
    app.mount(host);
    await settlePromises();

    await choose('jadwal-filter-level', 'Semua Level');
    await choose('jadwal-filter-kelas', 'X IPA 1');
    await choose('jadwal-filter-level', 'Level 11');
    expect(document.body.textContent).toContain(
      'Pilih tahun ajaran dan kelas untuk mulai melihat jadwal.',
    );

    stale.resolve({
      data: {
        list: [
          {
            id: 24,
            tahun_ajaran_id: 4,
            subject_id: 1,
            pegawai_id: 2,
            kelas_id: 7,
            room_id: 3,
            day: 'senin',
            start_time: '08:00',
            end_time: '09:30',
            subject: { name: 'Respons Sebelum Ganti Level' },
            pegawai: { name: 'Guru Satu' },
            kelas: { name: 'X IPA 1' },
            room: { name: 'Ruang 1' },
          },
        ],
        total: 1,
      },
    });
    await settlePromises();

    expect(document.body.textContent).not.toContain(
      'Respons Sebelum Ganti Level',
    );
    expect(document.body.textContent).toContain(
      'Pilih tahun ajaran dan kelas untuk mulai melihat jadwal.',
    );
  });

  it('uses filter-specific copy when a selected day has no matches', async () => {
    scheduleMock.getAll.mockImplementation(
      async (_search, _limit, _page, filters) =>
        filters?.belum_tahun_ajaran
          ? { data: { list: [], total: 0 } }
          : { data: { list: [], total: 0 } },
    );
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(JadwalMataPelajaran);
    app.mount(host);
    await settlePromises();

    await choose('jadwal-filter-level', 'Semua Level');
    await choose('jadwal-filter-kelas', 'X IPA 1');
    await choose('jadwal-filter-hari', 'Minggu');

    expect(document.body.textContent).toContain(
      'Tidak ada jadwal yang cocok dengan filter',
    );
    expect(document.body.textContent).toContain(
      'Coba pilih Semua Hari atau ubah kata pencarian.',
    );
    expect(document.body.textContent).not.toContain('Belum ada jadwal');
  });

  it('renders assignment messages as text instead of untrusted HTML', async () => {
    const unsafeMessage =
      'Tahun ajaran <img data-xss="1" src="x"> berhasil ditetapkan.';
    scheduleMock.getAll.mockImplementation(
      async (_search, _limit, _page, filters) => ({
        data: {
          list: filters?.belum_tahun_ajaran
            ? [
                {
                  id: 21,
                  tahun_ajaran_id: null,
                  subject_id: 1,
                  pegawai_id: 2,
                  kelas_id: 7,
                  room_id: 3,
                  day: 'minggu',
                  start_time: '15:00',
                  end_time: '16:30',
                  subject: { name: 'Sejarah' },
                  pegawai: { name: 'Guru Satu' },
                  kelas: { name: 'X IPA 1' },
                  room: { name: 'Ruang 1' },
                },
              ]
            : [],
          total: filters?.belum_tahun_ajaran ? 1 : 0,
        },
      }),
    );
    scheduleMock.assignAcademicYear.mockResolvedValue({
      message: unsafeMessage,
      data: { id: 21 },
    });
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(JadwalMataPelajaran);
    app.mount(host);
    await settlePromises();

    const legacyTab = Array.from(
      document.querySelectorAll<HTMLButtonElement>('button'),
    ).find((button) =>
      button.textContent?.includes('Belum ditetapkan tahun ajaran'),
    );
    legacyTab!.click();
    await settlePromises();
    const assignButton = Array.from(
      document.querySelectorAll<HTMLButtonElement>('button'),
    ).find((button) => button.textContent?.includes('Tetapkan Tahun'));
    assignButton!.click();
    await settlePromises();
    await choose('legacy-target-year', '2026/2027');
    const submitButton = Array.from(
      document.querySelectorAll<HTMLButtonElement>('button'),
    ).find((button) => button.textContent?.includes('TETAPKAN TAHUN'));
    submitButton!.click();
    await settlePromises();

    expect(scheduleMock.assignAcademicYear).toHaveBeenCalledWith('21', 4);
    expect(document.querySelector('img[data-xss="1"]')).toBeNull();
    expect(document.body.textContent).toContain(unsafeMessage);
  });
});
