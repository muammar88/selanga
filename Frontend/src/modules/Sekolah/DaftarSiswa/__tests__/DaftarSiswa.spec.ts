import { pengaturanKartuSiswaService } from '@/service/sekolah/pengaturan_kartu_siswa';
import { siswaService } from '@/service/sekolah/siswa';
import { createDefaultKartuSiswaLayout } from '../pengaturanKartuSiswa';
import { createPinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, nextTick, type App } from 'vue';
import DaftarSiswa from '../DaftarSiswa.vue';

vi.mock('@/components/Table/BaseTable.vue', () => ({
  default: {
    props: ['columns', 'data', 'loading', 'pagination', 'searchPlaceholder', 'addLabel'],
    template: '<div data-base-table>Data siswa table</div>',
  },
}));

vi.mock('../components/SiswaFormModal.vue', () => ({
  default: { template: '<div />' },
}));
vi.mock('../components/SiswaQrModal.vue', () => ({
  default: { template: '<div />' },
}));
vi.mock('@/components/Modal/SecureDeleteModal.vue', () => ({
  default: { template: '<div />' },
}));

vi.mock('@/service/sekolah/siswa', () => ({
  siswaService: {
    getAll: vi.fn(),
    delete: vi.fn(),
    promote: vi.fn(),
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

describe('DaftarSiswa card settings tab', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  beforeEach(() => {
    vi.mocked(siswaService.getAll).mockResolvedValue({
      data: { list: [], total: 0 },
    } as unknown as Awaited<ReturnType<typeof siswaService.getAll>>);
    vi.mocked(pengaturanKartuSiswaService.get).mockResolvedValue({
      data: cardSettings,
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
  });

  async function mountPage() {
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(DaftarSiswa);
    app.use(createPinia());
    app.mount(host);
    await waitFor(() => host?.querySelectorAll('[role="tab"]').length === 2);
  }

  function tab(label: string) {
    return Array.from(host?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? []).find(
      (button) => button.textContent?.includes(label),
    );
  }

  async function waitFor(condition: () => boolean) {
    for (let attempt = 0; attempt < 50; attempt += 1) {
      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 5));
      if (condition()) return;
    }
  }

  it('shows both tabs with no students and renders the real card editor when clicked', async () => {
    await mountPage();

    expect(tab('Data Siswa')).toBeDefined();
    expect(tab('Pengaturan Kartu Siswa')).toBeDefined();
    expect(tab('Data Siswa')?.getAttribute('aria-selected')).toBe('true');

    tab('Pengaturan Kartu Siswa')?.click();
    await waitFor(() => Boolean(host?.textContent?.includes('Simpan Pengaturan')));

    expect(pengaturanKartuSiswaService.get).toHaveBeenCalledTimes(1);
    expect(host?.textContent).toContain('Data contoh');
    expect(host?.textContent).toContain('Konten belakang kartu');
  });

  it('keeps the settings tab visible and offers retry when the API fails', async () => {
    vi.mocked(pengaturanKartuSiswaService.get).mockRejectedValueOnce(new Error('offline'));
    await mountPage();

    tab('Pengaturan Kartu Siswa')?.click();
    await waitFor(() => Boolean(host?.textContent?.includes('Coba Lagi')));

    expect(tab('Pengaturan Kartu Siswa')).toBeDefined();
    expect(host?.textContent).toContain('Data siswa tetap dapat digunakan');
    expect(tab('Data Siswa')).toBeDefined();
  });
});
