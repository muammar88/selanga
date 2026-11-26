import { useSekolahStore } from '@/stores/sekolahStore';
import { pengaturanUmumService } from '@/service/sekolah/pengaturan_umum';
import { createPinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, nextTick, type App } from 'vue';
import PengaturanUmum from '../PengaturanUmum.vue';

vi.mock('@/components/Modal/ImageCropModal.vue', async () => {
  const { defineComponent, h } = await import('vue');
  return {
    default: defineComponent({
      name: 'ImageCropModalStub',
      props: {
        show: Boolean,
        imageFile: Object,
        aspectRatio: Number,
        label: String,
      },
      emits: ['crop', 'close'],
      setup(props, { emit }) {
        return () =>
          props.show
            ? h(
                'div',
                {
                  'data-testid': 'crop-modal',
                  'data-aspect-ratio': props.aspectRatio ?? 'free',
                  'data-label': props.label,
                },
                [
                  h(
                    'button',
                    {
                      type: 'button',
                      'data-testid': 'crop-confirm',
                      onClick: () =>
                        emit(
                          'crop',
                          new Blob(['cropped-building'], { type: 'image/jpeg' }),
                          'data:image/jpeg;base64,Y3JvcHBlZA==',
                        ),
                    },
                    'Crop dan gunakan',
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      'data-testid': 'crop-cancel',
                      onClick: () => emit('close'),
                    },
                    'Batal',
                  ),
                ],
              )
            : null;
      },
    }),
  };
});

vi.mock('@/service/sekolah/pengaturan_umum', () => ({
  pengaturanUmumService: {
    get: vi.fn(),
    update: vi.fn(),
  },
}));

const baseSettings = {
  name: 'Sekolah Uji',
  primary_color: '#FFFFFF',
  secondary_color: '#0D4F82',
  timezone: 'Asia/Jakarta',
  meta: {
    colors: { primary: '#FFFFFF', secondary: '#0D4F82' },
    hero: { headline_prefix: 'Tetap Ada' },
  },
};

describe('PengaturanUmum foto bangunan sekolah', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;
  let pinia: ReturnType<typeof createPinia>;
  const createObjectURL = vi.fn(() => 'blob:building-draft');
  const revokeObjectURL = vi.fn();

  beforeEach(() => {
    pinia = createPinia();
    vi.mocked(pengaturanUmumService.get).mockReset();
    vi.mocked(pengaturanUmumService.update).mockReset();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: createObjectURL,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: revokeObjectURL,
    });
    createObjectURL.mockClear();
    revokeObjectURL.mockClear();
  });

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  async function mountSettings(settings = baseSettings) {
    vi.mocked(pengaturanUmumService.get).mockResolvedValueOnce({
      data: settings,
    });
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(PengaturanUmum);
    app.use(pinia);
    app.mount(host);
    await waitFor(() => Boolean(findButton('Simpan Perubahan')));
  }

  function findButton(label: string) {
    return Array.from(host?.querySelectorAll<HTMLButtonElement>('button') ?? []).find((button) =>
      button.textContent?.includes(label),
    );
  }

  async function chooseBuildingFile() {
    await chooseFile(2);
  }

  async function chooseFile(inputIndex: number) {
    const input = host?.querySelectorAll<HTMLInputElement>('input[type="file"]')[inputIndex];
    if (!input) throw new Error('Input file tidak ditemukan');
    const file = new File(['building'], 'building.jpg', { type: 'image/jpeg' });
    Object.defineProperty(input, 'files', {
      configurable: true,
      value: [file],
    });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await nextTick();
  }

  async function waitFor(condition: () => boolean) {
    for (let attempt = 0; attempt < 40; attempt += 1) {
      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 5));
      if (condition()) return;
    }
  }

  it('shows the saved image clearly and opens crop without uploading immediately', async () => {
    await mountSettings({
      ...baseSettings,
      meta: {
        ...baseSettings.meta,
        sidebar_building_image: '/public/sekolah/1/sidebar_building_image/old.webp',
      },
    });

    const preview = host?.querySelector<HTMLImageElement>(
      'img[alt="Preview foto bangunan sekolah"]',
    );
    expect(preview).not.toBeNull();
    expect(preview?.getAttribute('src')).toContain(
      '/public/sekolah/1/sidebar_building_image/old.webp',
    );
    expect(preview?.className).not.toContain('blur');

    await chooseBuildingFile();
    expect(host?.querySelector('[data-testid="crop-modal"]')).not.toBeNull();
    expect(host?.querySelector<HTMLInputElement>('#pengaturan-foto-bangunan')?.value).toBe('');
    expect(pengaturanUmumService.update).not.toHaveBeenCalled();
  });

  it('locks the building crop to 4:5 and leaves logo and icon behavior unchanged', async () => {
    await mountSettings();

    await chooseBuildingFile();
    expect(
      Number(host?.querySelector('[data-testid="crop-modal"]')?.getAttribute('data-aspect-ratio')),
    ).toBeCloseTo(4 / 5);
    host?.querySelector<HTMLButtonElement>('[data-testid="crop-cancel"]')?.click();
    await nextTick();

    await chooseFile(1);
    expect(
      host?.querySelector('[data-testid="crop-modal"]')?.getAttribute('data-aspect-ratio'),
    ).toBe('1');
    host?.querySelector<HTMLButtonElement>('[data-testid="crop-cancel"]')?.click();
    await nextTick();

    await chooseFile(0);
    expect(
      host?.querySelector('[data-testid="crop-modal"]')?.getAttribute('data-aspect-ratio'),
    ).toBe('free');
    host?.querySelector<HTMLButtonElement>('[data-testid="crop-cancel"]')?.click();
    await nextTick();

    await chooseBuildingFile();
    expect(
      Number(host?.querySelector('[data-testid="crop-modal"]')?.getAttribute('data-aspect-ratio')),
    ).toBeCloseTo(4 / 5);
  });

  it('keeps the previously saved photo when crop is cancelled', async () => {
    const savedSettings = {
      ...baseSettings,
      meta: {
        ...baseSettings.meta,
        sidebar_building_image: '/public/sekolah/1/sidebar_building_image/old.webp',
      },
    };
    await mountSettings(savedSettings);

    await chooseBuildingFile();
    host?.querySelector<HTMLButtonElement>('[data-testid="crop-cancel"]')?.click();
    await nextTick();

    expect(host?.querySelector('[data-testid="crop-modal"]')).toBeNull();
    expect(
      host
        ?.querySelector<HTMLImageElement>('img[alt="Preview foto bangunan sekolah"]')
        ?.getAttribute('src'),
    ).toContain('old.webp');
    expect(createObjectURL).not.toHaveBeenCalled();
    expect(pengaturanUmumService.update).not.toHaveBeenCalled();
  });

  it('uploads the approved crop only on save and syncs the sidebar metadata', async () => {
    const updatedSettings = {
      ...baseSettings,
      meta: {
        ...baseSettings.meta,
        sidebar_building_image: '/public/sekolah/1/sidebar_building_image/new-crop.webp',
      },
    };
    await mountSettings();
    vi.mocked(pengaturanUmumService.get).mockResolvedValueOnce({
      data: updatedSettings,
    });
    vi.mocked(pengaturanUmumService.update).mockResolvedValueOnce({
      data: updatedSettings,
    });

    await chooseBuildingFile();
    host?.querySelector<HTMLButtonElement>('[data-testid="crop-confirm"]')?.click();
    await nextTick();

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(host?.textContent).toContain('Draft crop belum disimpan.');
    expect(host?.textContent).toContain('Ganti foto');
    expect(pengaturanUmumService.update).not.toHaveBeenCalled();

    findButton('Simpan Perubahan')?.click();
    await waitFor(() => vi.mocked(pengaturanUmumService.update).mock.calls.length === 1);

    const formData = vi.mocked(pengaturanUmumService.update).mock.calls[0][0];
    const uploaded = formData.get('sidebar_building_image');
    expect(uploaded).toBeInstanceOf(File);
    expect((uploaded as File).name).toContain('sidebar_building_image');
    expect(formData.get('remove_sidebar_building_image')).toBeNull();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:building-draft');
    expect(useSekolahStore(pinia).pageMeta.meta.sidebar_building_image).toBe(
      updatedSettings.meta.sidebar_building_image,
    );
  });

  it('keeps the drafted image and saved sidebar data when save fails', async () => {
    const savedSettings = {
      ...baseSettings,
      meta: {
        ...baseSettings.meta,
        sidebar_building_image: '/public/sekolah/1/sidebar_building_image/old.webp',
      },
    };
    await mountSettings(savedSettings);
    vi.mocked(pengaturanUmumService.update).mockRejectedValueOnce(new Error('update failed'));

    await chooseBuildingFile();
    host?.querySelector<HTMLButtonElement>('[data-testid="crop-confirm"]')?.click();
    await nextTick();
    findButton('Simpan Perubahan')?.click();
    await waitFor(() => Boolean(document.body.textContent?.includes('Gagal memperbarui')));

    expect(
      host?.querySelector('img[alt="Preview foto bangunan sekolah"]')?.getAttribute('src'),
    ).toBe('blob:building-draft');
    expect(host?.textContent).toContain('Draft crop belum disimpan.');
    expect(useSekolahStore(pinia).pageMeta.meta.sidebar_building_image).toBe(
      savedSettings.meta.sidebar_building_image,
    );
  });

  it('removes the saved image only when save succeeds', async () => {
    const savedSettings = {
      ...baseSettings,
      meta: {
        ...baseSettings.meta,
        sidebar_building_image: '/public/sekolah/1/sidebar_building_image/old.webp',
      },
    };
    const removedSettings = {
      ...baseSettings,
      meta: {
        ...baseSettings.meta,
        sidebar_building_image: null,
      },
    };
    await mountSettings(savedSettings);
    vi.mocked(pengaturanUmumService.get).mockResolvedValueOnce({
      data: removedSettings,
    });
    vi.mocked(pengaturanUmumService.update).mockResolvedValueOnce({
      data: removedSettings,
    });

    host?.querySelector<HTMLButtonElement>('[aria-label="Hapus foto bangunan sekolah"]')?.click();
    await nextTick();
    expect(host?.textContent).toContain('Foto akan dihapus setelah tombol Simpan ditekan.');
    expect(pengaturanUmumService.update).not.toHaveBeenCalled();

    findButton('Simpan Perubahan')?.click();
    await waitFor(() => vi.mocked(pengaturanUmumService.update).mock.calls.length === 1);

    const formData = vi.mocked(pengaturanUmumService.update).mock.calls[0][0];
    expect(formData.get('remove_sidebar_building_image')).toBe('true');
    expect(formData.get('sidebar_building_image')).toBeNull();
    expect(useSekolahStore(pinia).pageMeta.meta.sidebar_building_image).toBeNull();
  });

  it('shows a useful settings error instead of a broken saved preview', async () => {
    await mountSettings({
      ...baseSettings,
      meta: {
        ...baseSettings.meta,
        sidebar_building_image: '/public/sekolah/1/sidebar_building_image/missing.webp',
      },
    });

    host
      ?.querySelector<HTMLImageElement>('img[alt="Preview foto bangunan sekolah"]')
      ?.dispatchEvent(new Event('error'));
    await nextTick();

    expect(host?.querySelector('img[alt="Preview foto bangunan sekolah"]')).toBeNull();
    expect(host?.textContent).toContain('Foto tersimpan gagal dimuat');
    expect(host?.textContent).toContain('Pilih foto baru atau hapus foto ini.');
  });
});
