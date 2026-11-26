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
  let decodeMock: ReturnType<typeof vi.fn>;
  let objectUrlId: number;
  const originalResizeObserver = globalThis.ResizeObserver;
  const originalImage = Object.getOwnPropertyDescriptor(globalThis, 'Image');
  const originalCreateObjectUrl = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
  const originalRevokeObjectUrl = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');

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
    objectUrlId = 0;
    decodeMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(globalThis, 'Image', {
      configurable: true,
      writable: true,
      value: class MockImage {
        src = '';
        decode = decodeMock;
      },
    });
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(() => `blob:asset-preview-${++objectUrlId}`),
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(),
    });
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
    if (originalImage) {
      Object.defineProperty(globalThis, 'Image', originalImage);
    } else {
      delete (globalThis as { Image?: typeof Image }).Image;
    }
    if (originalCreateObjectUrl) {
      Object.defineProperty(URL, 'createObjectURL', originalCreateObjectUrl);
    } else {
      delete (URL as { createObjectURL?: typeof URL.createObjectURL }).createObjectURL;
    }
    if (originalRevokeObjectUrl) {
      Object.defineProperty(URL, 'revokeObjectURL', originalRevokeObjectUrl);
    } else {
      delete (URL as { revokeObjectURL?: typeof URL.revokeObjectURL }).revokeObjectURL;
    }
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

  function settingsWithAssets(
    assets: Partial<typeof initialSettings.assets>,
    overrides: Partial<typeof initialSettings> = {},
  ) {
    return {
      ...structuredClone(initialSettings),
      ...overrides,
      assets: {
        ...structuredClone(initialSettings.assets),
        ...assets,
      },
    };
  }

  function assetCard(label: string) {
    return Array.from(host?.querySelectorAll<HTMLElement>('.rounded-2xl') ?? []).find((card) =>
      card.querySelector('label')?.textContent?.includes(label),
    );
  }

  async function chooseAssetFile(inputId: string) {
    const input = host?.querySelector<HTMLInputElement>(`#${inputId}`);
    if (!input) throw new Error(`File input not found: ${inputId}`);
    Object.defineProperty(input, 'files', {
      configurable: true,
      value: [new File(['image'], 'kartu.png', { type: 'image/png' })],
    });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await nextTick();
  }

  it('does not request assets that the server marks as missing', async () => {
    await mountEditor();

    expect(pengaturanKartuSiswaService.getAsset).not.toHaveBeenCalled();
    expect(host?.textContent?.match(/Belum ada gambar/g)).toHaveLength(4);
  });

  it('keeps successful assets visible and retries only the failed asset', async () => {
    vi.mocked(pengaturanKartuSiswaService.get).mockResolvedValueOnce({
      data: settingsWithAssets({ background_depan: true, stempel: true }),
    });
    vi.mocked(pengaturanKartuSiswaService.getAsset).mockImplementation((key) =>
      key === 'background_depan'
        ? Promise.reject(new Error('asset unavailable'))
        : Promise.resolve(new Blob(['stempel'], { type: 'image/png' })),
    );

    await mountEditor();
    await waitFor(() => Boolean(assetCard('Stempel sekolah')?.querySelector('img')));
    await waitFor(() => Boolean(assetCard('Latar depan')?.textContent?.includes('Coba lagi')));

    expect(assetCard('Stempel sekolah')?.querySelector('img')).not.toBeNull();
    expect(assetCard('Latar depan')?.textContent).toContain('Gambar gagal dimuat.');
    expect(button('Hapus background depan', assetCard('Latar depan')!)).toBeDefined();
    expect(textarea()).not.toBeNull();

    vi.mocked(pengaturanKartuSiswaService.getAsset).mockResolvedValue(
      new Blob(['background'], { type: 'image/png' }),
    );
    button('Coba lagi', assetCard('Latar depan')!)?.click();
    await waitFor(() => Boolean(assetCard('Latar depan')?.querySelector('img')));
    await waitFor(() => !host?.textContent?.includes('Aset terdampak'));

    const requestedKeys = vi
      .mocked(pengaturanKartuSiswaService.getAsset)
      .mock.calls.map(([key]) => key);
    expect(requestedKeys).toEqual(['background_depan', 'stempel', 'background_depan']);
    expect(assetCard('Latar depan')?.textContent).not.toContain('Gambar gagal dimuat.');
    expect(assetCard('Stempel sekolah')?.querySelector('img')).not.toBeNull();
  });

  it('does not duplicate retry requests and keeps asset errors out of dirty state', async () => {
    vi.mocked(pengaturanKartuSiswaService.get).mockResolvedValueOnce({
      data: settingsWithAssets({ background_depan: true }),
    });
    vi.mocked(pengaturanKartuSiswaService.getAsset).mockRejectedValueOnce(new Error('offline'));

    await mountEditor();
    await waitFor(() => Boolean(assetCard('Latar depan')?.textContent?.includes('Coba lagi')));

    let rejectRetry!: (error: Error) => void;
    vi.mocked(pengaturanKartuSiswaService.getAsset).mockReturnValueOnce(
      new Promise((_resolve, reject) => {
        rejectRetry = reject;
      }) as ReturnType<typeof pengaturanKartuSiswaService.getAsset>,
    );

    const retryButton = button('Coba lagi', assetCard('Latar depan')!);
    retryButton?.click();
    retryButton?.click();
    await waitFor(() => pengaturanKartuSiswaService.getAsset.mock.calls.length === 2);
    rejectRetry(new Error('still offline'));
    await waitFor(() => Boolean(assetCard('Latar depan')?.textContent?.includes('Coba lagi')));

    expect(pengaturanKartuSiswaService.getAsset).toHaveBeenCalledTimes(2);
    expect(button('Simpan Pengaturan')?.disabled).toBe(true);
  });

  it('acknowledges a successful save when reloading one asset fails', async () => {
    vi.mocked(pengaturanKartuSiswaService.update).mockResolvedValueOnce({
      data: settingsWithAssets(
        {
          background_depan: true,
        },
        { konten_belakang: 'Ketentuan tersimpan' },
      ),
    });
    vi.mocked(pengaturanKartuSiswaService.getAsset).mockRejectedValueOnce(new Error('offline'));

    await mountEditor();
    await changeContent('Ketentuan tersimpan');
    button('Simpan Pengaturan')?.click();
    await waitFor(() =>
      Boolean(
        document.body.textContent?.includes(
          'Pengaturan tersimpan, tetapi beberapa gambar belum dapat dimuat',
        ),
      ),
    );

    expect(pengaturanKartuSiswaService.update).toHaveBeenCalledTimes(1);
    expect(pengaturanKartuSiswaService.getAsset).toHaveBeenCalledTimes(1);
    expect(textarea()?.value).toBe('Ketentuan tersimpan');
    expect(host?.textContent).toContain('Aset terdampak: Latar depan');
  });

  it('treats an undecodable blob as a recoverable preview error', async () => {
    vi.mocked(pengaturanKartuSiswaService.get).mockResolvedValueOnce({
      data: settingsWithAssets({ stempel: true }),
    });
    vi.mocked(pengaturanKartuSiswaService.getAsset).mockResolvedValueOnce(
      new Blob(['not-an-image'], { type: 'image/png' }),
    );
    decodeMock.mockRejectedValueOnce(new Error('decode failed'));

    await mountEditor();
    await waitFor(() =>
      Boolean(assetCard('Stempel sekolah')?.textContent?.includes('Gambar tidak dapat dibaca')),
    );

    expect(assetCard('Stempel sekolah')?.textContent).toContain('Coba lagi');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:asset-preview-1');
  });

  it('ignores a stale asset response after choosing a local replacement', async () => {
    vi.mocked(pengaturanKartuSiswaService.get).mockResolvedValueOnce({
      data: settingsWithAssets({ background_depan: true }),
    });
    vi.mocked(pengaturanKartuSiswaService.getAsset).mockRejectedValueOnce(new Error('offline'));

    await mountEditor();
    await waitFor(() => Boolean(assetCard('Latar depan')?.textContent?.includes('Coba lagi')));

    let resolveRetry!: (blob: Blob) => void;
    vi.mocked(pengaturanKartuSiswaService.getAsset).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveRetry = resolve;
      }) as ReturnType<typeof pengaturanKartuSiswaService.getAsset>,
    );
    button('Coba lagi', assetCard('Latar depan')!)?.click();
    await chooseAssetFile('kartu-bg-depan');

    resolveRetry(new Blob(['old-server'], { type: 'image/png' }));
    await nextTick();
    await nextTick();

    expect(assetCard('Latar depan')?.querySelector('img')).not.toBeNull();
    expect(assetCard('Latar depan')?.textContent).not.toContain('Gambar gagal dimuat.');
    expect(host?.textContent).not.toContain('Aset terdampak');
  });

  it('does not create an object URL for an asset response after unmount', async () => {
    vi.mocked(pengaturanKartuSiswaService.get).mockResolvedValueOnce({
      data: settingsWithAssets({ background_depan: true }),
    });
    let resolveAsset!: (blob: Blob) => void;
    vi.mocked(pengaturanKartuSiswaService.getAsset).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveAsset = resolve;
      }) as ReturnType<typeof pengaturanKartuSiswaService.getAsset>,
    );

    await mountEditor(false);
    await waitFor(() => pengaturanKartuSiswaService.getAsset.mock.calls.length === 1);
    app?.unmount();
    app = null;
    resolveAsset(new Blob(['late'], { type: 'image/png' }));
    await Promise.resolve();
    await Promise.resolve();
    await nextTick();

    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it('removes the beforeunload listener when unmounted during the initial load', async () => {
    let finishLoad!: (value: {
      data: typeof initialSettings;
    }) => void;
    vi.mocked(pengaturanKartuSiswaService.get).mockReturnValueOnce(
      new Promise((resolve) => {
        finishLoad = resolve;
      }) as ReturnType<typeof pengaturanKartuSiswaService.get>,
    );
    const addListener = vi.spyOn(window, 'addEventListener');
    const removeListener = vi.spyOn(window, 'removeEventListener');

    await mountEditor(false);
    await waitFor(() => pengaturanKartuSiswaService.get.mock.calls.length === 1);

    const beforeUnloadAdd = addListener.mock.calls.find(
      ([eventName]) => eventName === 'beforeunload',
    );
    expect(beforeUnloadAdd).toBeDefined();
    expect(host?.textContent).toContain('Memuat pengaturan kartu siswa');

    app?.unmount();
    app = null;
    const beforeUnloadRemove = removeListener.mock.calls.find(
      ([eventName]) => eventName === 'beforeunload',
    );
    expect(beforeUnloadRemove?.[1]).toBe(beforeUnloadAdd?.[1]);

    finishLoad({ data: structuredClone(initialSettings) });
    await Promise.resolve();
    await Promise.resolve();
    await nextTick();

    expect(
      addListener.mock.calls.filter(([eventName]) => eventName === 'beforeunload'),
    ).toHaveLength(1);
    expect(
      removeListener.mock.calls.filter(([eventName]) => eventName === 'beforeunload'),
    ).toHaveLength(1);
  });

  it('ignores a pending asset response after the user removes that asset', async () => {
    vi.mocked(pengaturanKartuSiswaService.get).mockResolvedValueOnce({
      data: settingsWithAssets({ background_depan: true }),
    });
    let resolveAsset!: (blob: Blob) => void;
    vi.mocked(pengaturanKartuSiswaService.getAsset).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveAsset = resolve;
      }) as ReturnType<typeof pengaturanKartuSiswaService.getAsset>,
    );

    await mountEditor();
    await waitFor(() => pengaturanKartuSiswaService.getAsset.mock.calls.length === 1);
    button('Hapus background depan', assetCard('Latar depan')!)?.click();
    resolveAsset(new Blob(['late'], { type: 'image/png' }));
    await Promise.resolve();
    await Promise.resolve();
    await nextTick();

    expect(URL.createObjectURL).not.toHaveBeenCalled();
    expect(assetCard('Latar depan')?.textContent).toContain('Belum ada gambar');
  });

  it('revokes a preview URL that becomes stale during decode', async () => {
    vi.mocked(pengaturanKartuSiswaService.get).mockResolvedValueOnce({
      data: settingsWithAssets({ background_depan: true }),
    });
    vi.mocked(pengaturanKartuSiswaService.getAsset).mockResolvedValueOnce(
      new Blob(['background'], { type: 'image/png' }),
    );
    let resolveDecode!: () => void;
    decodeMock.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        resolveDecode = resolve;
      }),
    );

    await mountEditor();
    await waitFor(() => vi.mocked(URL.createObjectURL).mock.calls.length === 1);
    button('Hapus background depan', assetCard('Latar depan')!)?.click();
    resolveDecode();
    await Promise.resolve();
    await Promise.resolve();
    await nextTick();
    await waitFor(() => vi.mocked(URL.revokeObjectURL).mock.calls.length === 1);

    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:asset-preview-1');
  });

  it('ignores an in-flight asset response after a confirmed reset', async () => {
    vi.mocked(pengaturanKartuSiswaService.get).mockResolvedValueOnce({
      data: settingsWithAssets({ background_depan: true }),
    });
    let resolveAsset!: (blob: Blob) => void;
    vi.mocked(pengaturanKartuSiswaService.getAsset).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveAsset = resolve;
      }) as ReturnType<typeof pengaturanKartuSiswaService.getAsset>,
    );

    await mountEditor();
    await waitFor(() => pengaturanKartuSiswaService.getAsset.mock.calls.length === 1);
    button('Kembalikan ke Bawaan')?.click();
    await waitFor(() => Boolean(document.querySelector('[role="dialog"]')));
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]');
    button('Kembalikan ke Bawaan', dialog ?? document)?.click();
    await waitFor(() => textarea()?.value === '');

    resolveAsset(new Blob(['late-reset'], { type: 'image/png' }));
    await Promise.resolve();
    await Promise.resolve();
    await nextTick();

    expect(URL.createObjectURL).not.toHaveBeenCalled();
    expect(assetCard('Latar depan')?.textContent).toContain('Belum ada gambar');
  });

  it('warns about legacy low-contrast text and applies the correction only to the draft', async () => {
    const legacySettings = structuredClone(initialSettings);
    legacySettings.layout_config.depan.textColor = '#FFFFFF';
    vi.mocked(pengaturanKartuSiswaService.get).mockResolvedValueOnce({
      data: legacySettings,
    });

    await mountEditor();
    await waitFor(() =>
      Boolean(host?.textContent?.includes('Warna teks belum memenuhi kontras 4,5:1')),
    );

    expect(pengaturanKartuSiswaService.update).not.toHaveBeenCalled();
    expect(button('Simpan Pengaturan')?.disabled).toBe(true);
    button('Gunakan teks gelap depan')?.click();
    await nextTick();

    expect(host?.textContent).not.toContain('Warna teks belum memenuhi kontras 4,5:1');
    expect(host?.textContent).toContain('Warna teks depan diubah menjadi #0F2155 pada draft');
    expect(button('Simpan Pengaturan')?.disabled).toBe(false);
  });

  it('removes only the selected background and adjusts unreadable text in the save payload', async () => {
    const settings = settingsWithAssets(
      { background_depan: true, background_belakang: true },
      {
        layout_config: {
          ...structuredClone(initialSettings.layout_config),
          depan: {
            ...structuredClone(initialSettings.layout_config.depan),
            textColor: '#FFFFFF',
          },
        },
      },
    );
    vi.mocked(pengaturanKartuSiswaService.get).mockResolvedValueOnce({ data: settings });
    vi.mocked(pengaturanKartuSiswaService.getAsset).mockResolvedValue(
      new Blob(['asset'], { type: 'image/png' }),
    );
    vi.mocked(pengaturanKartuSiswaService.update).mockImplementationOnce(async (payload) => {
      const layout = JSON.parse(String(payload.get('layout_config')));
      return {
        data: settingsWithAssets(
          { background_belakang: true },
          { layout_config: layout },
        ),
      };
    });

    await mountEditor();
    await waitFor(() =>
      Boolean(
        assetCard('Latar depan')?.querySelector('img') &&
          assetCard('Latar belakang')?.querySelector('img'),
      ),
    );
    button('Hapus background depan', assetCard('Latar depan')!)?.click();
    await nextTick();

    expect(assetCard('Latar depan')?.textContent).toContain('Belum ada gambar');
    expect(assetCard('Latar belakang')?.querySelector('img')).not.toBeNull();
    expect(host?.textContent).toContain('Warna teks depan disesuaikan menjadi #0F2155');
    expect(host?.textContent).not.toContain('Warna teks belum memenuhi kontras 4,5:1');

    button('Simpan Pengaturan')?.click();
    await waitFor(() => pengaturanKartuSiswaService.update.mock.calls.length === 1);
    const payload = pengaturanKartuSiswaService.update.mock.calls[0]?.[0];
    if (!(payload instanceof FormData)) throw new Error('FormData save payload not found');
    const savedLayout = JSON.parse(String(payload.get('layout_config')));

    expect(payload.get('hapus_background_depan')).toBe('true');
    expect(payload.has('hapus_background_belakang')).toBe(false);
    expect(savedLayout.depan.textColor).toBe('#0F2155');
    expect(savedLayout.belakang.textColor).toBe('#0F2155');
    await waitFor(
      () =>
        Boolean(assetCard('Latar belakang')?.querySelector('img')) &&
        !host?.textContent?.includes('Background depan dihapus pada draft'),
    );
    expect(assetCard('Latar depan')?.textContent).toContain('Belum ada gambar');
  });

  it('keeps a removed background in the draft when saving fails', async () => {
    vi.mocked(pengaturanKartuSiswaService.get).mockResolvedValueOnce({
      data: settingsWithAssets({ background_depan: true }),
    });
    vi.mocked(pengaturanKartuSiswaService.getAsset).mockResolvedValue(
      new Blob(['asset'], { type: 'image/png' }),
    );
    vi.mocked(pengaturanKartuSiswaService.update).mockRejectedValueOnce({
      response: { data: { message: 'Gagal menyimpan penghapusan' } },
    });

    await mountEditor();
    await waitFor(() => Boolean(assetCard('Latar depan')?.querySelector('img')));
    button('Hapus background depan', assetCard('Latar depan')!)?.click();
    await nextTick();
    button('Simpan Pengaturan')?.click();
    await waitFor(() =>
      Boolean(document.body.textContent?.includes('Gagal menyimpan penghapusan')),
    );

    expect(assetCard('Latar depan')?.textContent).toContain('Belum ada gambar');
    expect(button('Simpan Pengaturan')?.disabled).toBe(false);
  });

  it.each([
    {
      name: 'back only',
      actions: ['Hapus background belakang'],
      deleted: { background_depan: false, background_belakang: true },
    },
    {
      name: 'both sides',
      actions: ['Hapus background depan', 'Hapus background belakang'],
      deleted: { background_depan: true, background_belakang: true },
    },
  ])('removes $name through the existing draft and save contract', async ({ actions, deleted }) => {
    vi.mocked(pengaturanKartuSiswaService.get).mockResolvedValueOnce({
      data: settingsWithAssets({ background_depan: true, background_belakang: true }),
    });
    vi.mocked(pengaturanKartuSiswaService.getAsset).mockResolvedValue(
      new Blob(['asset'], { type: 'image/png' }),
    );
    vi.mocked(pengaturanKartuSiswaService.update).mockImplementationOnce(async (payload) => {
      const layout = JSON.parse(String(payload.get('layout_config')));
      return { data: settingsWithAssets({}, { layout_config: layout }) };
    });

    await mountEditor();
    await waitFor(() =>
      Boolean(
        assetCard('Latar depan')?.querySelector('img') &&
          assetCard('Latar belakang')?.querySelector('img'),
      ),
    );
    for (const action of actions) {
      const card =
        action.includes('belakang') ? assetCard('Latar belakang') : assetCard('Latar depan');
      button(action, card!)?.click();
      await nextTick();
    }
    button('Simpan Pengaturan')?.click();
    await waitFor(() => pengaturanKartuSiswaService.update.mock.calls.length === 1);

    const payload = pengaturanKartuSiswaService.update.mock.calls[0]?.[0];
    if (!(payload instanceof FormData)) throw new Error('FormData save payload not found');
    expect(payload.has('hapus_background_depan')).toBe(deleted.background_depan);
    expect(payload.has('hapus_background_belakang')).toBe(deleted.background_belakang);
  });

  it('allows an uploaded replacement after a background is removed', async () => {
    vi.mocked(pengaturanKartuSiswaService.get).mockResolvedValueOnce({
      data: settingsWithAssets({ background_depan: true }),
    });
    vi.mocked(pengaturanKartuSiswaService.getAsset).mockResolvedValue(
      new Blob(['asset'], { type: 'image/png' }),
    );

    await mountEditor();
    await waitFor(() => Boolean(assetCard('Latar depan')?.querySelector('img')));
    button('Hapus background depan', assetCard('Latar depan')!)?.click();
    await nextTick();
    await chooseAssetFile('kartu-bg-depan');
    await waitFor(() => Boolean(assetCard('Latar depan')?.querySelector('img')));

    button('Simpan Pengaturan')?.click();
    await waitFor(() => pengaturanKartuSiswaService.update.mock.calls.length === 1);
    const payload = pengaturanKartuSiswaService.update.mock.calls[0]?.[0];
    if (!(payload instanceof FormData)) throw new Error('FormData save payload not found');

    expect(payload.get('background_depan')).toBeInstanceOf(File);
    expect(payload.has('hapus_background_depan')).toBe(false);
  });

  it('preserves local content when saving fails', async () => {
    await mountEditor();
    await chooseAssetFile('kartu-bg-depan');
    vi.mocked(pengaturanKartuSiswaService.update).mockRejectedValueOnce({
      response: { data: { message: 'Simpan ditolak' } },
    });

    await changeContent('Ketentuan yang belum tersimpan');
    button('Simpan Pengaturan')?.click();
    await waitFor(() => Boolean(document.body.textContent?.includes('Simpan ditolak')));

    expect(textarea()?.value).toBe('Ketentuan yang belum tersimpan');
    expect(assetCard('Latar depan')?.querySelector('img')).not.toBeNull();
    expect(assetCard('Latar depan')?.textContent).toContain('Hapus background depan');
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
