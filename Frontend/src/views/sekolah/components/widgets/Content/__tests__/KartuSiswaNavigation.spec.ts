import { daftarKelasService } from '@/service/sekolah/daftar_kelas';
import { pengaturanKartuSiswaService } from '@/service/sekolah/pengaturan_kartu_siswa';
import { siswaService } from '@/service/sekolah/siswa';
import { useTabStore } from '@/stores/useTabStore';
import type { Navigation } from '@/types/navigation';
import type { Tab } from '@/types/tab';
import { createDefaultKartuSiswaLayout } from '@/modules/Sekolah/DaftarSiswa/pengaturanKartuSiswa';
import { createPinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, type App } from 'vue';
import ContentViews from '../ContentViews.vue';

vi.mock('@/components/Table/BaseTable.vue', () => ({
  default: {
    template: '<div data-student-table>Data siswa table</div>',
  },
}));

vi.mock('@/service/sekolah/siswa', () => ({
  siswaService: {
    getAll: vi.fn(),
    preparePrintData: vi.fn(),
  },
}));

vi.mock('@/service/sekolah/daftar_kelas', () => ({
  daftarKelasService: {
    getOptions: vi.fn(),
  },
}));

vi.mock('@/service/sekolah/pengaturan_kartu_siswa', () => ({
  pengaturanKartuSiswaService: {
    get: vi.fn(),
    update: vi.fn(),
    reset: vi.fn(),
    getAsset: vi.fn(),
  },
}));

vi.mock('@/utils/qr-code', () => ({
  renderQrDataUrl: vi.fn(async (payload: string) => `data:image/png;base64,${payload}`),
}));

const navigation: Navigation = [
  {
    id: 1,
    name: 'Siswa',
    icon: 'school',
    path: 'siswa',
    tabs: [],
    submenus: [
      {
        id: 11,
        name: 'Daftar Siswa',
        icon: 'school',
        path: 'daftar_siswa',
        tabs: [
          { id: 101, name: 'Daftar Siswa', path: 'daftar_siswa', icon: 'id-badge-2' },
          {
            id: 102,
            name: 'Pengaturan Kartu Siswa',
            path: 'pengaturan_kartu_siswa',
            icon: 'credit-card',
          },
          {
            id: 103,
            name: 'Cetak Kartu Siswa',
            path: 'cetak_kartu_siswa',
            icon: 'printer',
          },
          { id: 104, name: 'Orang Tua / Wali', path: 'orang_tua_wali', icon: 'friends' },
        ],
      },
    ],
  },
];

const tabs: Tab[] = navigation[0]!.submenus[0]!.tabs;
const cardSettings = {
  has_template: false,
  updated_at: null,
  layout_config: createDefaultKartuSiswaLayout(),
  konten_belakang: '',
  teks_penerbitan: '',
  nama_kepala_sekolah: '',
  jabatan_kepala_sekolah: 'Kepala Sekolah',
  assets: {
    background_depan: false,
    background_belakang: false,
    tanda_tangan: false,
    stempel: false,
  },
  sekolah: {
    name: 'Sekolah Uji',
    logo: null,
    alamat: 'Jl. Pendidikan',
    kabupaten_kota: 'Banda Aceh',
    primary_color: '#FFFFFF',
    secondary_color: '#0F2155',
  },
};

describe('navigasi halaman kartu siswa', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;
  const originalResizeObserver = globalThis.ResizeObserver;

  class MockResizeObserver {
    observe = vi.fn();
    disconnect = vi.fn();
  }

  beforeEach(() => {
    globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
    vi.mocked(siswaService.getAll).mockResolvedValue({
      data: { list: [], total: 0 },
    } as Awaited<ReturnType<typeof siswaService.getAll>>);
    vi.mocked(daftarKelasService.getOptions).mockResolvedValue({ data: [] });
    vi.mocked(pengaturanKartuSiswaService.get).mockResolvedValue({
      data: structuredClone(cardSettings),
    });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    app?.unmount();
    host?.remove();
    document.body.replaceChildren();
    app = null;
    host = null;
    vi.restoreAllMocks();
    if (originalResizeObserver) {
      globalThis.ResizeObserver = originalResizeObserver;
    } else {
      delete (globalThis as { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
    }
  });

  async function mountDashboard() {
    const pinia = createPinia();
    const store = useTabStore(pinia);
    store.addTab(tabs);
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({ render: () => h(ContentViews, { navigation }) });
    app.use(pinia);
    app.mount(host);
    await waitFor(() => Boolean(host?.querySelector('[data-student-table]')));
    return store;
  }

  function tab(label: string) {
    return Array.from(host?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? []).find(
      (button) => button.textContent?.trim() === label,
    );
  }

  async function waitFor(condition: () => boolean, attempts = 300) {
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 10));
      if (condition()) return;
    }
    throw new Error('Timed out waiting for dashboard state');
  }

  it('loads settings and print directly from main tabs and guards a real draft', async () => {
    const store = await mountDashboard();

    expect(Array.from(host?.querySelectorAll('[role="tab"]') ?? []).map((item) => item.textContent?.trim())).toEqual([
      'Daftar Siswa',
      'Pengaturan Kartu Siswa',
      'Cetak Kartu Siswa',
      'Orang Tua / Wali',
    ]);
    expect(host?.querySelector('[data-student-table]')).not.toBeNull();
    expect(host?.querySelector('textarea')).toBeNull();

    tab('Cetak Kartu Siswa')?.click();
    await waitFor(() => Boolean(host?.querySelector('input[type="search"]')));
    expect(store.activeTabPath).toBe('cetak_kartu_siswa');
    expect(host?.querySelector('textarea')).toBeNull();

    tab('Pengaturan Kartu Siswa')?.click();
    await waitFor(() => Boolean(host?.querySelector('textarea')));
    expect(store.activeTabPath).toBe('pengaturan_kartu_siswa');

    const textarea = host?.querySelector<HTMLTextAreaElement>('textarea');
    if (!textarea) throw new Error('Editor textarea not found');
    textarea.value = 'Draf halaman utama';
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();

    tab('Cetak Kartu Siswa')?.click();
    await waitFor(() => Boolean(document.querySelector('[role="dialog"]')));
    expect(store.activeTabPath).toBe('pengaturan_kartu_siswa');
    expect(document.body.textContent).toContain('Perubahan Belum Disimpan');
    expect(host?.querySelector<HTMLTextAreaElement>('textarea')?.value).toBe('Draf halaman utama');
    tab('Cetak Kartu Siswa')?.click();
    await nextTick();
    expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(1);

    Array.from(document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button'))
      .find((button) => button.textContent?.trim() === 'Batal')
      ?.click();
    await waitFor(() => !document.querySelector('[role="dialog"]'));
    expect(store.activeTabPath).toBe('pengaturan_kartu_siswa');
    expect(host?.querySelector<HTMLTextAreaElement>('textarea')?.value).toBe('Draf halaman utama');

    tab('Cetak Kartu Siswa')?.click();
    await waitFor(() => Boolean(document.querySelector('[role="dialog"]')));
    Array.from(document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button'))
      .find((button) => button.textContent?.trim() === 'Tinggalkan Halaman')
      ?.click();
    await waitFor(() => Boolean(host?.querySelector('input[type="search"]')));

    expect(store.activeTabPath).toBe('cetak_kartu_siswa');
    expect(host?.querySelector('textarea')).toBeNull();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(
      Array.from(
        host?.querySelectorAll('.session-breadcrumb__label') ?? [],
      ).map((item) => item.textContent?.trim()),
    ).toEqual(['Siswa', 'Daftar Siswa', 'Cetak Kartu Siswa']);

    tab('Pengaturan Kartu Siswa')?.click();
    await waitFor(() => Boolean(host?.querySelector('textarea')));
    tab('Daftar Siswa')?.click();
    await waitFor(() => Boolean(host?.querySelector('[data-student-table]')));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(store.activeTabPath).toBe('daftar_siswa');
  });
});
