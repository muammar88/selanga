import { createApp, h, nextTick, ref, type App } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/service/sekolah/tahun_ajaran', () => ({
  tahunAjaranService: {
    getAllOption: vi.fn(),
  },
}));
vi.mock('@/service/sekolah/ppdb', () => ({
  ppdbService: {
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
}));
vi.mock('@/service/sekolah/siswa', () => ({
  siswaService: {
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
}));
vi.mock('@/service/sekolah/orang_tua_wali', () => ({
  orangTuaWaliService: { getOptions: vi.fn() },
}));
vi.mock('@/service/sekolah/daftar_kelas', () => ({
  daftarKelasService: { getOptions: vi.fn() },
}));

import { daftarKelasService } from '@/service/sekolah/daftar_kelas';
import { orangTuaWaliService } from '@/service/sekolah/orang_tua_wali';
import { ppdbService } from '@/service/sekolah/ppdb';
import { siswaService } from '@/service/sekolah/siswa';
import { tahunAjaranService } from '@/service/sekolah/tahun_ajaran';
import DaftarPpdbFormModal from '../../DaftarPpdb/components/DaftarPpdbFormModal.vue';
import SiswaFormModal from '../../DaftarSiswa/components/SiswaFormModal.vue';

const yearMock = tahunAjaranService as unknown as {
  getAllOption: ReturnType<typeof vi.fn>;
};
const ppdbMock = ppdbService as unknown as {
  getById: ReturnType<typeof vi.fn>;
};
const siswaMock = siswaService as unknown as {
  getById: ReturnType<typeof vi.fn>;
};
const parentMock = orangTuaWaliService as unknown as {
  getOptions: ReturnType<typeof vi.fn>;
};
const classMock = daftarKelasService as unknown as {
  getOptions: ReturnType<typeof vi.fn>;
};

const years = [
  {
    id: 9,
    name: '2026/2027',
    start_date: '2026-07-01',
    end_date: '2027-06-30',
    active: true,
    is_current: true,
  },
  {
    id: 8,
    name: '2025/2026',
    start_date: '2025-07-01',
    end_date: '2026-06-30',
    active: false,
    is_current: false,
  },
];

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

describe('academic-year defaults in affected forms', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  beforeEach(() => {
    vi.clearAllMocks();
    yearMock.getAllOption.mockResolvedValue({
      data: { list: years, current_count: 1 },
    });
    parentMock.getOptions.mockResolvedValue({ data: [] });
    classMock.getOptions.mockResolvedValue({ data: [] });
  });

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
    document.body.innerHTML = '';
  });

  async function mountForm(
    component: typeof DaftarPpdbFormModal | typeof SiswaFormModal,
    mode: 'add' | 'edit' = 'add',
    initialData: Record<string, unknown> | null = null,
  ) {
    const show = ref(false);
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({
      render: () =>
        h(component, {
          show: show.value,
          mode,
          initialData,
          loading: false,
        }),
    });
    app.mount(host);
    show.value = true;
    await settlePromises();
    return { show };
  }

  it('selects the active year when adding PPDB', async () => {
    await mountForm(DaftarPpdbFormModal);

    expect(document.querySelector('#schedule-day')?.textContent).toContain('2026/2027');
  });

  it('keeps the historical PPDB year when editing', async () => {
    ppdbMock.getById.mockResolvedValue({
      data: {
        id: 2,
        name: 'PPDB Lama',
        tahun_ajaran_id: 8,
        start_date: '2025-07-01',
        end_date: '2026-06-30',
        ppdbAlur: [],
      },
    });
    await mountForm(DaftarPpdbFormModal, 'edit', { id: 2 });

    expect(document.querySelector('#schedule-day')?.textContent).toContain('2025/2026');
  });

  it('selects the active year when adding a student', async () => {
    await mountForm(SiswaFormModal);

    expect(document.querySelector<HTMLSelectElement>('#tahun_ajaran_id')?.value).toBe('9');
  });

  it('keeps the historical student year when editing', async () => {
    siswaMock.getById.mockResolvedValue({
      data: {
        id: 3,
        name: 'Siswa Lama',
        tahun_ajaran_id: 8,
      },
    });
    await mountForm(SiswaFormModal, 'edit', { id: 3 });

    expect(document.querySelector<HTMLSelectElement>('#tahun_ajaran_id')?.value).toBe('8');
  });

  it('clears stale student options after a failed reload', async () => {
    const { show } = await mountForm(SiswaFormModal);
    expect(document.querySelector<HTMLSelectElement>('#tahun_ajaran_id')?.value).toBe('9');

    show.value = false;
    await settlePromises();
    yearMock.getAllOption.mockRejectedValueOnce(new Error('offline'));
    show.value = true;
    await settlePromises();

    expect(document.querySelector<HTMLSelectElement>('#tahun_ajaran_id')?.value).toBe('');
    expect(document.querySelector('#tahun_ajaran_id option[value="9"]')).toBeNull();
    expect(document.querySelector('[role="alert"]')?.textContent).toContain(
      'Opsi siswa gagal dimuat',
    );
  });

  it('preserves student input while retrying options and only fills an unset year', async () => {
    yearMock.getAllOption.mockRejectedValueOnce(new Error('offline'));
    await mountForm(SiswaFormModal);

    const nameInput = document.querySelector<HTMLInputElement>('#name');
    nameInput!.value = 'Nama Yang Sedang Diisi';
    nameInput!.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();

    yearMock.getAllOption.mockResolvedValueOnce({
      data: {
        list: [
          {
            id: 10,
            name: '2027/2028',
            start_date: '2027-07-01',
            end_date: '2028-06-30',
            active: true,
            is_current: true,
          },
        ],
        current_count: 1,
      },
    });
    Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
      .find((button) => button.textContent?.includes('Muat ulang opsi'))
      ?.click();
    await settlePromises();

    expect(document.querySelector<HTMLInputElement>('#name')?.value).toBe(
      'Nama Yang Sedang Diisi',
    );
    expect(
      document.querySelector<HTMLSelectElement>('#tahun_ajaran_id')?.value,
    ).toBe('10');
    expect(document.querySelector('[role="alert"]')).toBeNull();
  });

  it('ignores a stale student options response after a newer form session opens', async () => {
    const firstOptions = deferred<{
      data: {
        list: typeof years;
        current_count: number;
      };
    }>();
    yearMock.getAllOption.mockReturnValueOnce(firstOptions.promise);
    const { show } = await mountForm(SiswaFormModal);

    show.value = false;
    await settlePromises();
    show.value = true;
    await settlePromises();

    const nameInput = document.querySelector<HTMLInputElement>('#name');
    nameInput!.value = 'Isian Sesi Terbaru';
    nameInput!.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();

    firstOptions.resolve({
      data: {
        list: [
          {
            id: 7,
            name: '2024/2025',
            start_date: '2024-07-01',
            end_date: '2025-06-30',
            active: true,
            is_current: true,
          },
        ],
        current_count: 1,
      },
    });
    await settlePromises();

    expect(document.querySelector<HTMLInputElement>('#name')?.value).toBe(
      'Isian Sesi Terbaru',
    );
    expect(
      document.querySelector<HTMLSelectElement>('#tahun_ajaran_id')?.value,
    ).toBe('9');
  });
});
