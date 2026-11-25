import { createApp, nextTick, type App } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import JadwalAbsensiUmumView from '../JadwalAbsensiUmum.vue';

vi.mock('@/service/sekolah/jenis_absensi_umum', () => ({
  jenisAbsensiUmumService: {
    getAll: vi.fn(),
  },
}));

vi.mock('@/service/sekolah/jadwal_absensi_umum', () => ({
  jadwalAbsensiUmumService: {
    getAll: vi.fn(),
    delete: vi.fn(),
  },
}));

import { jenisAbsensiUmumService } from '@/service/sekolah/jenis_absensi_umum';
import { jadwalAbsensiUmumService } from '@/service/sekolah/jadwal_absensi_umum';

const jenisServiceMock = jenisAbsensiUmumService as unknown as {
  getAll: ReturnType<typeof vi.fn>;
};
const jadwalServiceMock = jadwalAbsensiUmumService as unknown as {
  getAll: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
};

async function settlePromises() {
  for (let index = 0; index < 4; index += 1) {
    await Promise.resolve();
  }
  await nextTick();
}

describe('JadwalAbsensiUmum view', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  beforeEach(() => {
    vi.clearAllMocks();
    jenisServiceMock.getAll.mockResolvedValue({
      message: 'Success',
      data: {
        list: [
          {
            id: 12,
            name: 'Salat',
            description: null,
            is_active: true,
            created_at: '21 November 2026 08:00',
            updated_at: '21 November 2026 08:00',
          },
          {
            id: 15,
            name: 'Kegiatan Lama',
            description: null,
            is_active: false,
            created_at: '21 November 2026 08:00',
            updated_at: '21 November 2026 08:00',
          },
        ],
        total: 2,
      },
    });
    jadwalServiceMock.getAll.mockResolvedValue({
      message: 'Success',
      data: {
        list: [],
        total: 0,
      },
    });
  });

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
  });

  it('lists inactive types in the filter but only active types in add', async () => {
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(JadwalAbsensiUmumView);
    app.mount(host);
    await settlePromises();

    const filter = document.querySelector<HTMLSelectElement>('#filter-jenis-jadwal');
    expect(filter).not.toBeNull();
    expect(Array.from(filter!.options).map((option) => option.textContent?.trim())).toEqual(
      expect.arrayContaining(['Salat', 'Kegiatan Lama (Nonaktif)']),
    );
    expect(jenisServiceMock.getAll).toHaveBeenCalledWith(undefined, 100, 1);

    const addButton = Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(
      (button) => button.textContent?.includes('Tambah Jadwal'),
    );
    addButton?.click();
    await settlePromises();

    const modalType = document.querySelector<HTMLSelectElement>('#jadwal-jenis-absensi');
    expect(modalType).not.toBeNull();
    expect(Array.from(modalType!.options).map((option) => option.value)).toEqual(['', '12']);
    expect(modalType!.textContent).not.toContain('Kegiatan Lama');
  });

  it('renders one logical schedule with all of its days in a single row', async () => {
    jadwalServiceMock.getAll.mockResolvedValue({
      message: 'Success',
      data: {
        list: [
          {
            id: 44,
            jenis_absensi_umum_id: 12,
            days_of_week: [1, 2, 3, 4],
            name: 'Masuk Sekolah',
            start_time: '07:00',
            tolerance_minutes: 10,
            end_time: '07:30',
            is_active: true,
            jenis_absensi_umum: { id: 12, name: 'Kehadiran Sekolah', is_active: true },
            created_at: '25 November 2026 08:00',
            updated_at: '25 November 2026 08:00',
          },
        ],
        total: 1,
      },
    });
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(JadwalAbsensiUmumView);
    app.mount(host);
    await settlePromises();

    expect(host.textContent).toContain('Senin, Selasa, Rabu, Kamis');
    expect(
      Array.from(host.querySelectorAll('tbody tr')).filter((row) =>
        row.textContent?.includes('Masuk Sekolah'),
      ),
    ).toHaveLength(1);
    expect(jadwalServiceMock.getAll).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, limit: 10 }),
    );
  });
});
