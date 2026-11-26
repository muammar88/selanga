import { daftarKelasService } from '@/service/sekolah/daftar_kelas';
import { pengaturanKartuSiswaService } from '@/service/sekolah/pengaturan_kartu_siswa';
import { siswaService } from '@/service/sekolah/siswa';
import { API_URL } from '@/config/config';
import { renderQrDataUrl } from '@/utils/qr-code';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, nextTick, type App } from 'vue';
import CetakKartuSiswa from '../components/CetakKartuSiswa.vue';
import { createDefaultKartuSiswaLayout } from '../pengaturanKartuSiswa';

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
    getAsset: vi.fn(),
  },
}));

vi.mock('@/utils/qr-code', () => ({
  renderQrDataUrl: vi.fn(async (payload: string) => `data:image/png;base64,${payload}`),
}));

const students = Array.from({ length: 12 }, (_, index) => ({
  id: index + 1,
  name: `Siswa ${String(index + 1).padStart(2, '0')}`,
  nis: `NIS-${String(index + 1).padStart(3, '0')}`,
  photo: null,
  gender: index % 2 === 0 ? 'laki_laki' : 'perempuan',
  level: 10,
  status: 'aktif',
  kelas_id: index % 3 === 0 ? null : 7,
  kelas: index % 3 === 0 ? null : 'X Uji',
}));

const templateData = {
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

describe('CetakKartuSiswa', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;
  const originalResizeObserver = globalThis.ResizeObserver;
  const originalImageDecode = HTMLImageElement.prototype.decode;

  class MockResizeObserver {
    observe = vi.fn();
    disconnect = vi.fn();
  }

  beforeEach(() => {
    globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
    Object.defineProperty(HTMLImageElement.prototype, 'decode', {
      configurable: true,
      value: vi.fn().mockResolvedValue(undefined),
    });
    vi.mocked(daftarKelasService.getOptions).mockResolvedValue({
      data: [{ id: 7, name: 'X Uji', level: 10 }],
    });
    vi.mocked(pengaturanKartuSiswaService.get).mockResolvedValue({
      data: structuredClone(templateData),
    });
    vi.mocked(siswaService.getAll).mockImplementation(
      async (_search?: string, limit = 10, page = 1) => {
        if (limit === 100) {
          return { data: { list: students, total: students.length } };
        }
        const start = (page - 1) * limit;
        return {
          data: {
            list: students.slice(start, start + limit),
            total: students.length,
          },
        };
      },
    );
    vi.mocked(siswaService.preparePrintData).mockImplementation(async (ids) => ({
      data: ids.map((id) => {
        const student = students.find((candidate) => candidate.id === id)!;
        return {
          id: student.id,
          name: student.name,
          nis: student.nis,
          photo: null,
          birth_place: 'Banda Aceh',
          birth_date: '2010-05-14T00:00:00.000Z',
          address: `Alamat ${student.id}`,
          kelas: student.kelas,
          qr_payload: `selanga:student:v1:token-${student.id}`,
        };
      }),
    }));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    app?.unmount();
    host?.remove();
    document.body.replaceChildren();
    app = null;
    host = null;
    vi.restoreAllMocks();
    if (originalImageDecode) {
      Object.defineProperty(HTMLImageElement.prototype, 'decode', {
        configurable: true,
        value: originalImageDecode,
      });
    } else {
      delete (HTMLImageElement.prototype as { decode?: () => Promise<void> }).decode;
    }
    if (originalResizeObserver) {
      globalThis.ResizeObserver = originalResizeObserver;
    } else {
      delete (globalThis as { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
    }
  });

  async function mountComponent() {
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(CetakKartuSiswa);
    app.mount(host);
    await waitFor(() => host?.textContent?.includes('Siswa 01') ?? false);
  }

  function button(label: string) {
    return Array.from(host?.querySelectorAll<HTMLButtonElement>('button') ?? []).find((candidate) =>
      candidate.textContent?.includes(label),
    );
  }

  async function waitFor(condition: () => boolean, attempts = 120) {
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 10));
      if (condition()) return;
    }
    throw new Error(`Timed out waiting for UI state. Last UI: ${host?.textContent?.slice(-1200)}`);
  }

  it('keeps selections across pagination and invalidates them when filters change', async () => {
    await mountComponent();

    host?.querySelector<HTMLInputElement>('tbody input[type="checkbox"]')?.click();
    await waitFor(() => host?.textContent?.includes('1 siswa dipilih') ?? false);
    const next = Array.from(host?.querySelectorAll<HTMLButtonElement>('button') ?? []).find(
      (candidate) =>
        candidate.getAttribute('aria-label') === 'Halaman berikutnya' && !candidate.disabled,
    );
    next?.click();
    await waitFor(() => host?.textContent?.includes('Siswa 11') ?? false);
    host?.querySelector<HTMLInputElement>('tbody input[type="checkbox"]')?.click();
    await waitFor(() => host?.textContent?.includes('2 siswa dipilih') ?? false);

    button('Siapkan Pratinjau')?.click();
    await waitFor(() => host?.textContent?.includes('2 kartu · 1 halaman A4') ?? false);
    await waitFor(() => button('Cetak kartu A4')?.disabled === false);

    expect(siswaService.preparePrintData).toHaveBeenCalledWith([1, 11]);
    expect(renderQrDataUrl).toHaveBeenCalledWith('selanga:student:v1:token-1');
    expect(button('Cetak kartu A4')?.disabled).toBe(false);

    const search = host?.querySelector<HTMLInputElement>('input[type="search"]');
    if (!search) throw new Error('Search input not found');
    search.value = 'Siswa 02';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();

    expect(host?.textContent).toContain('0 siswa dipilih');
    expect(host?.textContent).toContain('Pilihan sebelumnya dihapus');
    expect(host?.textContent).not.toContain('2 kartu · 1 halaman A4');
  });

  it('maps validated print photos to the selected student in the snapshot', async () => {
    const studentsWithPhotos = students.map((student) => ({
      ...student,
      photo: `/public/sekolah/1/siswa/siswa-${student.id}.webp`,
    }));
    vi.mocked(siswaService.getAll).mockImplementation(
      async (_search?: string, limit = 10, page = 1) => {
        const start = (page - 1) * limit;
        return {
          data: {
            list: studentsWithPhotos.slice(start, start + limit),
            total: studentsWithPhotos.length,
          },
        };
      },
    );
    vi.mocked(siswaService.preparePrintData).mockImplementation(async (ids) => ({
      data: [...ids].reverse().map((id) => {
        const student = studentsWithPhotos.find((candidate) => candidate.id === id)!;
        return {
          id: student.id,
          name: student.name,
          nis: student.nis,
          photo: student.photo,
          birth_place: 'Banda Aceh',
          birth_date: '2010-05-14T00:00:00.000Z',
          address: `Alamat ${student.id}`,
          kelas: student.kelas,
          qr_payload: `selanga:student:v1:token-${student.id}`,
        };
      }),
    }));

    await mountComponent();
    const checkboxes = host?.querySelectorAll<HTMLInputElement>('tbody input[type="checkbox"]');
    checkboxes?.[0]?.click();
    checkboxes?.[1]?.click();
    await waitFor(() => host?.textContent?.includes('2 siswa dipilih') ?? false);
    button('Siapkan Pratinjau')?.click();
    await waitFor(() => button('Cetak kartu A4')?.disabled === false);

    expect(host?.querySelector<HTMLImageElement>('img[alt="Foto Siswa 01"]')?.src).toBe(
      `${API_URL}/public/sekolah/1/siswa/siswa-1.webp`,
    );
    expect(host?.querySelector<HTMLImageElement>('img[alt="Foto Siswa 02"]')?.src).toBe(
      `${API_URL}/public/sekolah/1/siswa/siswa-2.webp`,
    );
  });

  it('blocks print readiness for a broken photo and recovers through retry', async () => {
    const studentWithBrokenPhoto = {
      ...students[0]!,
      photo: '/public/sekolah/1/siswa/broken.webp',
    };
    vi.mocked(siswaService.getAll).mockResolvedValue({
      data: { list: [studentWithBrokenPhoto], total: 1 },
    });
    vi.mocked(siswaService.preparePrintData).mockResolvedValue({
      data: [
        {
          id: studentWithBrokenPhoto.id,
          name: studentWithBrokenPhoto.name,
          nis: studentWithBrokenPhoto.nis,
          photo: studentWithBrokenPhoto.photo,
          birth_place: 'Banda Aceh',
          birth_date: '2010-05-14T00:00:00.000Z',
          address: 'Alamat sintetis',
          kelas: studentWithBrokenPhoto.kelas,
          qr_payload: 'selanga:student:v1:token-broken',
        },
      ],
    });
    const decode = vi.mocked(HTMLImageElement.prototype.decode);
    decode.mockImplementation(async function (this: HTMLImageElement) {
      if (this.src.includes('/siswa/broken.webp')) {
        throw new Error('broken image');
      }
    });

    await mountComponent();
    host?.querySelector<HTMLInputElement>('tbody input[type="checkbox"]')?.click();
    await waitFor(() => host?.textContent?.includes('1 siswa dipilih') ?? false);
    button('Siapkan Pratinjau')?.click();
    await waitFor(() =>
      Boolean(host?.textContent?.includes('Gambar kartu siswa gagal dimuat')),
    );

    expect(button('Cetak kartu A4')).toBeUndefined();
    decode.mockResolvedValue(undefined);
    button('Coba lagi')?.click();
    await waitFor(() => button('Cetak kartu A4')?.disabled === false);

    expect(host?.querySelector('img[alt="Foto Siswa 01"]')).not.toBeNull();
  });

  it('waits for cloned print images and blocks the iframe when a photo cannot decode', async () => {
    await mountComponent();
    host?.querySelector<HTMLInputElement>('tbody input[type="checkbox"]')?.click();
    await waitFor(() => host?.textContent?.includes('1 siswa dipilih') ?? false);
    button('Siapkan Pratinjau')?.click();
    await waitFor(() => button('Cetak kartu A4')?.disabled === false);

    vi.mocked(HTMLImageElement.prototype.decode).mockRejectedValue(
      new Error('broken cloned image'),
    );
    button('Cetak kartu A4')?.click();
    await waitFor(() => Boolean(host?.textContent?.includes('Gambar kartu siswa gagal dimuat')));

    expect(document.querySelector('iframe[title="Dokumen cetak kartu siswa"]')).toBeNull();
  });

  it('locks stale rows immediately when the filter changes', async () => {
    await mountComponent();
    const staleCheckbox = host?.querySelector<HTMLInputElement>('tbody input[type="checkbox"]');
    if (!staleCheckbox) throw new Error('Student checkbox not found');

    const search = host?.querySelector<HTMLInputElement>('input[type="search"]');
    if (!search) throw new Error('Search input not found');
    search.value = 'Siswa 02';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();

    expect(host?.textContent).toContain('Memuat siswa...');
    expect(host?.querySelector('tbody input[type="checkbox"]')).toBeNull();
    staleCheckbox.click();
    await nextTick();
    expect(host?.textContent).toContain('0 siswa dipilih');
  });

  it('selects all filtered results across pages and prepares a multipage snapshot', async () => {
    await mountComponent();

    button('Pilih seluruh hasil filter')?.click();
    await waitFor(() => host?.textContent?.includes('12 siswa dipilih') ?? false);
    button('Siapkan Pratinjau')?.click();
    await waitFor(() => host?.textContent?.includes('12 kartu · 2 halaman A4') ?? false);
    await waitFor(() => button('Cetak kartu A4')?.disabled === false);

    expect(siswaService.preparePrintData).toHaveBeenCalledWith([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ]);
    expect(host?.textContent).toContain('Sisi depan');
    expect(host?.textContent).toContain('A4 portrait');

    button('Belakang saja')?.click();
    await waitFor(() => !host?.textContent?.includes('12 kartu · 2 halaman A4'));
    expect(button('Siapkan Pratinjau')?.disabled).toBe(false);

    button('Siapkan Pratinjau')?.click();
    await waitFor(() => host?.textContent?.includes('12 kartu · 2 halaman A4') ?? false);
    expect(host?.textContent).toContain('Sisi belakang');
    expect(siswaService.preparePrintData).toHaveBeenLastCalledWith([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ]);
  });

  it('selects all filtered results beyond the per-request backend limit', async () => {
    const manyStudents = Array.from({ length: 501 }, (_, index) => ({
      ...students[index % students.length]!,
      id: index + 1,
      name: index === 0 ? 'Siswa 01' : `Siswa Massal ${index + 1}`,
      nis: `MASSAL-${String(index + 1).padStart(3, '0')}`,
    }));
    vi.mocked(siswaService.getAll).mockImplementation(
      async (_search?: string, limit = 10, page = 1) => {
        const start = (page - 1) * limit;
        return {
          data: {
            list: manyStudents.slice(start, start + limit),
            total: manyStudents.length,
          },
        };
      },
    );

    await mountComponent();
    button('Pilih seluruh hasil filter (501 siswa)')?.click();
    await waitFor(() => host?.textContent?.includes('501 siswa dipilih') ?? false);

    expect(siswaService.getAll).toHaveBeenCalledWith('', 100, 6, undefined);
  });

  it('stops selecting all results after the print page unmounts', async () => {
    await mountComponent();
    let resolveBatch!: (value: {
      data: { list: typeof students; total: number };
    }) => void;
    vi.mocked(siswaService.getAll).mockImplementation((_search, limit = 10, page = 1) => {
      if (limit === 100) {
        return new Promise((resolve) => {
          resolveBatch = resolve;
        }) as ReturnType<typeof siswaService.getAll>;
      }
      const start = (page - 1) * limit;
      return Promise.resolve({
        data: {
          list: students.slice(start, start + limit),
          total: students.length,
        },
      }) as ReturnType<typeof siswaService.getAll>;
    });

    button('Pilih seluruh hasil filter')?.click();
    await waitFor(() => siswaService.getAll.mock.calls.some(([, limit]) => limit === 100));
    app?.unmount();
    app = null;
    resolveBatch({ data: { list: students, total: 501 } });
    await Promise.resolve();
    await Promise.resolve();
    await nextTick();

    expect(
      siswaService.getAll.mock.calls.filter(([, limit]) => limit === 100),
    ).toHaveLength(1);
  });

  it('blocks printing and offers retry when print assets cannot be prepared', async () => {
    vi.mocked(pengaturanKartuSiswaService.get).mockRejectedValueOnce(new Error('offline'));
    await mountComponent();

    button('Pilih seluruh hasil filter')?.click();
    await waitFor(() => host?.textContent?.includes('12 siswa dipilih') ?? false);
    button('Siapkan Pratinjau')?.click();
    await waitFor(() => host?.textContent?.includes('Coba lagi') ?? false);

    expect(host?.textContent).toContain('offline');
    expect(button('Cetak kartu A4')).toBeUndefined();
  });

  it('revokes object URLs created before another print asset fails', async () => {
    const originalCreateObjectUrl = URL.createObjectURL;
    const originalRevokeObjectUrl = URL.revokeObjectURL;
    const revoke = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn(() => 'blob:print-asset'),
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: revoke,
    });
    vi.mocked(pengaturanKartuSiswaService.get).mockResolvedValue({
      data: {
        ...structuredClone(templateData),
        assets: {
          ...templateData.assets,
          background_depan: true,
          stempel: true,
        },
      },
    });
    vi.mocked(pengaturanKartuSiswaService.getAsset).mockImplementation(async (key) => {
      if (key === 'stempel') throw new Error('asset failed');
      return new Blob(['asset'], { type: 'image/webp' });
    });

    try {
      await mountComponent();
      button('Pilih seluruh hasil filter')?.click();
      await waitFor(() => host?.textContent?.includes('12 siswa dipilih') ?? false);
      button('Siapkan Pratinjau')?.click();
      await waitFor(() => host?.textContent?.includes('Coba lagi') ?? false);

      expect(revoke).toHaveBeenCalledWith('blob:print-asset');
      expect(button('Cetak kartu A4')).toBeUndefined();
    } finally {
      Object.defineProperty(URL, 'createObjectURL', {
        configurable: true,
        value: originalCreateObjectUrl,
      });
      Object.defineProperty(URL, 'revokeObjectURL', {
        configurable: true,
        value: originalRevokeObjectUrl,
      });
    }
  });

  it('resolves a seed logo filename with the shared school logo helper', async () => {
    vi.mocked(pengaturanKartuSiswaService.get).mockResolvedValue({
      data: {
        ...structuredClone(templateData),
        sekolah: {
          ...templateData.sekolah,
          logo: 'logo-seed.webp',
        },
      },
    });

    await mountComponent();
    button('Pilih seluruh hasil filter')?.click();
    await waitFor(() => host?.textContent?.includes('12 siswa dipilih') ?? false);
    button('Siapkan Pratinjau')?.click();
    await waitFor(() => Boolean(host?.querySelector('img[alt="Logo sekolah"]')));

    expect(host?.querySelector<HTMLImageElement>('img[alt="Logo sekolah"]')?.src).toBe(
      `${API_URL}/public/sekolah/logo/logo-seed.webp`,
    );
  });
});
