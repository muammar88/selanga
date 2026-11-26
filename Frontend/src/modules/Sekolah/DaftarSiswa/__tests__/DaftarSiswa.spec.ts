import { siswaService } from '@/service/sekolah/siswa';
import { createPinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, type App } from 'vue';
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

describe('DaftarSiswa', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  beforeEach(() => {
    vi.mocked(siswaService.getAll).mockResolvedValue({
      data: { list: [], total: 0 },
    } as unknown as Awaited<ReturnType<typeof siswaService.getAll>>);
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
    await waitFor(() => Boolean(host?.querySelector('[data-base-table]')));
  }

  async function waitFor(condition: () => boolean) {
    for (let attempt = 0; attempt < 50; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 5));
      if (condition()) return;
    }
  }

  it('renders the student table as the only page content', async () => {
    await mountPage();

    expect(host?.querySelector('[data-base-table]')?.textContent).toContain('Data siswa table');
    expect(host?.querySelectorAll('[role="tab"], [role="tabpanel"]')).toHaveLength(0);
    expect(host?.querySelector('[aria-labelledby]')).toBeNull();
    expect(host?.textContent).not.toContain('Simpan Pengaturan');
    expect(host?.textContent).not.toContain('Siapkan Pratinjau');
    expect(siswaService.getAll).toHaveBeenCalledTimes(1);
  });

  it('keeps the table available when loading students fails', async () => {
    vi.mocked(siswaService.getAll).mockRejectedValueOnce(new Error('offline'));
    await mountPage();

    expect(host?.querySelector('[data-base-table]')).not.toBeNull();
    expect(console.error).toHaveBeenCalledWith(
      'Gagal mengambil data siswa:',
      expect.any(Error),
    );
  });
});
