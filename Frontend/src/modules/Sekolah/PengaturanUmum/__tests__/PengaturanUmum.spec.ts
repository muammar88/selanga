import { pengaturanUmumService } from '@/service/sekolah/pengaturan_umum';
import { useSekolahStore } from '@/stores/sekolahStore';
import { createPinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, nextTick, type App } from 'vue';
import PengaturanUmum from '../PengaturanUmum.vue';

vi.mock('@/service/sekolah/pengaturan_umum', () => ({
  pengaturanUmumService: {
    get: vi.fn(),
    update: vi.fn(),
  },
}));

const initialSettings = {
  name: 'Sekolah Uji',
  primary_color: '#7C3AED',
  secondary_color: '#0F766E',
  timezone: 'Asia/Jakarta',
};

describe('PengaturanUmum dashboard colors', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;
  let pinia: ReturnType<typeof createPinia>;

  beforeEach(() => {
    pinia = createPinia();
    vi.mocked(pengaturanUmumService.get).mockReset();
    vi.mocked(pengaturanUmumService.update).mockReset();
    vi.mocked(pengaturanUmumService.get).mockResolvedValue({
      data: { ...initialSettings },
    });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
    document.body.replaceChildren();
    document.head.querySelectorAll('script[src*="leaflet"]').forEach((script) => script.remove());
    vi.restoreAllMocks();
  });

  async function mountSettings() {
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(PengaturanUmum);
    app.use(pinia);
    app.mount(host);
    await waitFor(() => Boolean(findTextInput('#7C3AED')));

    return {
      store: useSekolahStore(pinia),
    };
  }

  function findTextInput(value: string) {
    return Array.from(host?.querySelectorAll<HTMLInputElement>('input[type="text"]') ?? []).find(
      (input) => input.value.toUpperCase() === value.toUpperCase(),
    );
  }

  function findButton(label: string) {
    return Array.from(host?.querySelectorAll<HTMLButtonElement>('button') ?? []).find((button) =>
      button.textContent?.includes(label),
    );
  }

  async function updateInput(input: HTMLInputElement, value: string) {
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
  }

  async function waitFor(condition: () => boolean) {
    for (let attempt = 0; attempt < 30; attempt += 1) {
      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 5));
      if (condition()) return;
    }
  }

  it('resets only the two color drafts and does not send a request', async () => {
    await mountSettings();

    findButton('Kembalikan ke Warna Default')?.click();
    await nextTick();

    expect(findTextInput('#FFFFFF')).toBeDefined();
    expect(findTextInput('#0F2155')).toBeDefined();
    const nameInput = Array.from(
      host?.querySelectorAll<HTMLInputElement>('input[type="text"]') ?? [],
    ).find((input) => input.value === 'Sekolah Uji');
    expect(nameInput).toBeDefined();
    expect(pengaturanUmumService.update).not.toHaveBeenCalled();

    const primaryInput = findTextInput('#FFFFFF');
    if (primaryInput) await updateInput(primaryInput, 'invalid-color');
    findButton('Simpan Perubahan')?.click();
    await waitFor(() => Boolean(host?.querySelector('[role="alert"]')));

    expect(pengaturanUmumService.update).not.toHaveBeenCalled();
    expect(host?.querySelector('[role="alert"]')?.textContent).toContain(
      'Warna utama harus berupa kode hex',
    );
  });

  it('keeps the last saved theme and form draft when update fails', async () => {
    const { store } = await mountSettings();
    expect(store.getSchoolColors).toEqual({
      primary: '#7C3AED',
      secondary: '#0F766E',
    });
    vi.mocked(pengaturanUmumService.update).mockRejectedValueOnce(new Error('update failed'));

    const primaryInput = findTextInput('#7C3AED');
    const secondaryInput = findTextInput('#0F766E');
    if (primaryInput) await updateInput(primaryInput, '#123456');
    if (secondaryInput) await updateInput(secondaryInput, '#654321');
    findButton('Simpan Perubahan')?.click();
    await waitFor(() => Boolean(document.body.textContent?.includes('Gagal memperbarui')));

    expect(store.getSchoolColors).toEqual({
      primary: '#7C3AED',
      secondary: '#0F766E',
    });
    expect(findTextInput('#123456')).toBeDefined();
    expect(findTextInput('#654321')).toBeDefined();
  });

  it('keeps the saved PUT colors when the follow-up reload fails', async () => {
    const { store } = await mountSettings();
    vi.mocked(pengaturanUmumService.get).mockRejectedValueOnce(new Error('reload failed'));
    vi.mocked(pengaturanUmumService.update).mockResolvedValueOnce({
      data: {
        ...initialSettings,
        primary_color: '#123456',
        secondary_color: '#654321',
      },
    });

    const primaryInput = findTextInput('#7C3AED');
    const secondaryInput = findTextInput('#0F766E');
    if (primaryInput) await updateInput(primaryInput, '#123456');
    if (secondaryInput) await updateInput(secondaryInput, '#654321');
    findButton('Simpan Perubahan')?.click();
    await waitFor(() =>
      Boolean(document.body.textContent?.includes('data terbaru gagal dimuat ulang')),
    );

    expect(pengaturanUmumService.update).toHaveBeenCalledTimes(1);
    expect(store.getSchoolColors).toEqual({
      primary: '#123456',
      secondary: '#654321',
    });
  });
});
