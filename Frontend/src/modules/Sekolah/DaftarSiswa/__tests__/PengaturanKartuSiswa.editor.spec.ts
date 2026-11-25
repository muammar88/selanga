import { pengaturanKartuSiswaService } from '@/service/sekolah/pengaturan_kartu_siswa';
import { useTabStore } from '@/stores/useTabStore';
import { createDefaultKartuSiswaLayout } from '../pengaturanKartuSiswa';
import { createPinia, type Pinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, nextTick, type App } from 'vue';
import PengaturanKartuSiswa from '../components/PengaturanKartuSiswa.vue';

vi.mock('@/service/sekolah/pengaturan_kartu_siswa', () => ({
  pengaturanKartuSiswaService: {
    get: vi.fn(),
    update: vi.fn(),
    reset: vi.fn(),
    getAsset: vi.fn(),
  },
}));

const initialSettings = {
  has_template: true,
  updated_at: '2026-11-25T08:00:00.000Z',
  layout_config: createDefaultKartuSiswaLayout(),
  konten_belakang: 'Ketentuan awal',
  teks_penerbitan: 'Banda Aceh, 25 November 2026',
  nama_kepala_sekolah: 'Drs. Ahmad',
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

describe('PengaturanKartuSiswa editor', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;
  let pinia: Pinia;
  let resizeObservers: MockResizeObserver[];
  const originalResizeObserver = globalThis.ResizeObserver;

  class MockResizeObserver {
    observe = vi.fn();
    disconnect = vi.fn();

    constructor(_callback: ResizeObserverCallback) {
      resizeObservers.push(this);
    }
  }

  beforeEach(() => {
    pinia = createPinia();
    resizeObservers = [];
    globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
    vi.mocked(pengaturanKartuSiswaService.get).mockResolvedValue({
      data: structuredClone(initialSettings),
    });
    vi.mocked(pengaturanKartuSiswaService.update).mockResolvedValue({
      data: {
        ...structuredClone(initialSettings),
        konten_belakang: 'Ketentuan baru',
      },
    });
    vi.mocked(pengaturanKartuSiswaService.reset).mockResolvedValue({
      data: {
        ...structuredClone(initialSettings),
        has_template: false,
        konten_belakang: '',
        nama_kepala_sekolah: '',
      },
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

  async function mountEditor(waitForEditor = true) {
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(PengaturanKartuSiswa);
    app.use(pinia);
    app.mount(host);
    if (waitForEditor) await waitFor(() => Boolean(textarea()));
  }

  function textarea() {
    return host?.querySelector<HTMLTextAreaElement>('textarea') ?? null;
  }

  function button(label: string, scope: ParentNode = host ?? document) {
    return Array.from(scope.querySelectorAll<HTMLButtonElement>('button')).find((candidate) =>
      candidate.textContent?.includes(label),
    );
  }

  async function changeContent(value: string) {
    const input = textarea();
    if (!input) throw new Error('Textarea not found');
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
  }

  async function waitFor(condition: () => boolean) {
    for (let attempt = 0; attempt < 50; attempt += 1) {
      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 5));
      if (condition()) return;
    }
  }

  it('preserves local content when saving fails', async () => {
    await mountEditor();
    vi.mocked(pengaturanKartuSiswaService.update).mockRejectedValueOnce({
      response: { data: { message: 'Simpan ditolak' } },
    });

    await changeContent('Ketentuan yang belum tersimpan');
    button('Simpan Pengaturan')?.click();
    await waitFor(() => Boolean(document.body.textContent?.includes('Simpan ditolak')));

    expect(textarea()?.value).toBe('Ketentuan yang belum tersimpan');
    expect(pengaturanKartuSiswaService.update).toHaveBeenCalledTimes(1);
  });

  it('keeps edits made while a save request is still running', async () => {
    await mountEditor();
    let finishSave!: (value: {
      data: typeof initialSettings & { konten_belakang: string };
    }) => void;
    vi.mocked(pengaturanKartuSiswaService.update).mockReturnValueOnce(
      new Promise((resolve) => {
        finishSave = resolve;
      }) as ReturnType<typeof pengaturanKartuSiswaService.update>,
    );

    await changeContent('Isi yang dikirim');
    button('Simpan Pengaturan')?.click();
    await waitFor(() => pengaturanKartuSiswaService.update.mock.calls.length === 1);

    await changeContent('Perubahan setelah tombol simpan diklik');
    finishSave({
      data: {
        ...structuredClone(initialSettings),
        konten_belakang: 'Isi yang dikirim',
      },
    });
    await waitFor(() =>
      Boolean(document.body.textContent?.includes('Perubahan terbaru masih belum disimpan')),
    );

    expect(textarea()?.value).toBe('Perubahan setelah tombol simpan diklik');
    expect(button('Simpan Pengaturan')?.disabled).toBe(false);
  });

  it('ignores a save response after the editor has unmounted', async () => {
    await mountEditor();
    let finishSave!: (value: {
      data: typeof initialSettings & { assets: typeof initialSettings.assets };
    }) => void;
    vi.mocked(pengaturanKartuSiswaService.update).mockReturnValueOnce(
      new Promise((resolve) => {
        finishSave = resolve;
      }) as ReturnType<typeof pengaturanKartuSiswaService.update>,
    );

    await changeContent('Isi yang sedang disimpan');
    button('Simpan Pengaturan')?.click();
    await waitFor(() => pengaturanKartuSiswaService.update.mock.calls.length === 1);

    app?.unmount();
    app = null;
    finishSave({
      data: {
        ...structuredClone(initialSettings),
        assets: {
          ...structuredClone(initialSettings.assets),
          background_depan: true,
        },
      },
    });
    await Promise.resolve();
    await Promise.resolve();
    await nextTick();

    expect(pengaturanKartuSiswaService.getAsset).not.toHaveBeenCalled();
  });

  it('applies the server response after a successful save', async () => {
    await mountEditor();
    vi.mocked(pengaturanKartuSiswaService.update).mockResolvedValueOnce({
      data: {
        ...structuredClone(initialSettings),
        konten_belakang: 'Ketentuan dari server',
        teks_penerbitan: 'Aceh Besar, 26 November 2026',
        nama_kepala_sekolah: 'Kepala Sekolah Baru',
      },
    });

    await changeContent('Ketentuan yang akan disimpan');
    button('Simpan Pengaturan')?.click();
    await waitFor(() => textarea()?.value === 'Ketentuan dari server');

    expect(pengaturanKartuSiswaService.update).toHaveBeenCalledTimes(1);
    expect(textarea()?.value).toBe('Ketentuan dari server');
    expect(
      host?.querySelector<HTMLInputElement>('input[placeholder="Nama penandatangan"]')?.value,
    ).toBe('Kepala Sekolah Baru');
    expect(
      host?.querySelector<HTMLInputElement>(
        'input[placeholder="Contoh: Banda Aceh, 25 November 2026"]',
      )?.value,
    ).toBe('Aceh Besar, 26 November 2026');
  });

  it('cancels reset without changing local content, then resets after confirmation', async () => {
    await mountEditor();
    await changeContent('Draf yang dipertahankan');

    button('Kembalikan ke Bawaan')?.click();
    await waitFor(() => Boolean(document.querySelector('[role="dialog"]')));
    const cancelButton = button('Batal', document);
    cancelButton?.click();
    await nextTick();

    expect(pengaturanKartuSiswaService.reset).not.toHaveBeenCalled();
    expect(textarea()?.value).toBe('Draf yang dipertahankan');

    button('Kembalikan ke Bawaan')?.click();
    await waitFor(() => Boolean(document.querySelector('[role="dialog"]')));
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]');
    button('Kembalikan ke Bawaan', dialog ?? document)?.click();
    await waitFor(() => pengaturanKartuSiswaService.reset.mock.calls.length === 1);
    await waitFor(() => textarea()?.value === '');

    expect(pengaturanKartuSiswaService.reset).toHaveBeenCalledTimes(1);
    expect(textarea()?.value).toBe('');
  });

  it('guards unsaved changes when another dashboard tab is selected', async () => {
    const tabStore = useTabStore(pinia);
    tabStore.tabs = [
      { id: 1, name: 'Daftar Siswa', path: '/sekolah/daftar-siswa', icon: '' },
      { id: 2, name: 'Dashboard', path: '/sekolah/dashboard', icon: '' },
    ];
    tabStore.activeTabPath = '/sekolah/daftar-siswa';
    await mountEditor();
    await changeContent('Draf yang harus dikonfirmasi');

    tabStore.setActiveTab('/sekolah/dashboard');
    await waitFor(() => Boolean(document.querySelector('[role="dialog"]')));

    expect(tabStore.activeTabPath).toBe('/sekolah/daftar-siswa');
    expect(document.body.textContent).toContain('Perubahan Belum Disimpan');

    button('Batal', document)?.click();
    await nextTick();
    expect(textarea()?.value).toBe('Draf yang harus dikonfirmasi');
    expect(tabStore.activeTabPath).toBe('/sekolah/daftar-siswa');
  });

  it('observes the preview dimensions after a failed load is retried successfully', async () => {
    vi.mocked(pengaturanKartuSiswaService.get).mockRejectedValueOnce(new Error('offline'));
    await mountEditor(false);
    await waitFor(() => Boolean(host?.textContent?.includes('Coba Lagi')));

    expect(resizeObservers).toHaveLength(0);
    button('Coba Lagi')?.click();
    await waitFor(() => Boolean(textarea()));
    await waitFor(() => resizeObservers.length === 1);

    expect(resizeObservers[0]?.observe).toHaveBeenCalledWith(
      host?.querySelector('.w-full.overflow-hidden'),
    );
  });
});
