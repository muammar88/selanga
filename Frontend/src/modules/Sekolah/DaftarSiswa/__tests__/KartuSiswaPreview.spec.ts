import { createDefaultKartuSiswaLayout } from '../pengaturanKartuSiswa';
import KartuSiswaPreview from '../components/KartuSiswaPreview.vue';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, nextTick, type App } from 'vue';

describe('KartuSiswaPreview', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
  });

  async function mountSide(
    side: 'depan' | 'belakang',
    content = 'Ketentuan dari pengaturan',
    options: {
      student?: {
        id: number;
        name: string;
        nis: string;
        kelas: string;
        birth: string;
        address: string;
        photoUrl: string | null;
      };
      printMode?: boolean;
    } = {},
  ) {
    const layout = createDefaultKartuSiswaLayout();
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(KartuSiswaPreview, {
      side,
      layout: layout[side],
      school: {
        name: 'Sekolah Uji',
        logo: null,
        alamat: 'Jl. Pendidikan',
        kabupaten_kota: 'Banda Aceh',
        primary_color: '#FFFFFF',
        secondary_color: '#0F2155',
      },
      logoUrl: '',
      backgroundUrl: null,
      signatureUrl: null,
      stampUrl: null,
      qrDataUrl: 'data:image/png;base64,qr',
      content,
      publicationText: 'Banda Aceh, 25 November 2026',
      signerName: 'Drs. Ahmad',
      signerPosition: 'Kepala Sekolah',
      student: options.student,
      printMode: options.printMode,
    });
    app.mount(host);
    await nextTick();
  }

  it('only renders front components on the front side', async () => {
    await mountSide('depan');

    expect(host?.textContent).toContain('Nama siswa');
    expect(host?.querySelector('img[alt="QR data contoh siswa"]')).not.toBeNull();
    expect(host?.textContent).not.toContain('Ketentuan penggunaan');
    expect(host?.textContent).not.toContain('Banda Aceh, 25 November 2026');
  });

  it('only renders back components on the back side', async () => {
    await mountSide('belakang');

    expect(host?.textContent).toContain('Ketentuan penggunaan');
    expect(host?.textContent).toContain('Banda Aceh, 25 November 2026');
    expect(host?.textContent).not.toContain('Nama siswa');
    expect(host?.querySelector('img[alt="QR data contoh siswa"]')).toBeNull();
  });

  it('renders user content as text instead of active HTML', async () => {
    await mountSide(
      'belakang',
      '<script>window.__issue058Xss = true</script><b>Ketentuan aman</b>',
    );

    expect(host?.querySelector('script')).toBeNull();
    expect(host?.querySelector('b')).toBeNull();
    expect(host?.textContent).toContain('<script>window.__issue058Xss = true</script>');
    expect(host?.textContent).toContain('<b>Ketentuan aman</b>');
  });

  it('renders real student data without the editor sample watermark', async () => {
    await mountSide('depan', '', {
      printMode: true,
      student: {
        id: 77,
        name: 'Siswa Sintetis Nyata',
        nis: 'TEST-077',
        kelas: 'XI Uji',
        birth: 'Aceh Besar, 7 Juli 2009',
        address: 'Alamat sintetis',
        photoUrl: 'data:image/png;base64,photo',
      },
    });

    expect(host?.textContent).toContain('Siswa Sintetis Nyata');
    expect(host?.textContent).toContain('TEST-077');
    expect(host?.textContent).toContain('XI Uji');
    expect(host?.textContent).toContain('Alamat sintetis');
    expect(host?.querySelector('img[alt="Foto Siswa Sintetis Nyata"]')).not.toBeNull();
    expect(host?.textContent).not.toContain('Aisyah Putri Nabila');
    expect(host?.textContent).not.toContain('Data contoh');
  });

  it.each(['depan', 'belakang'] as const)(
    'uses a pure white base on the %s side when no background image exists',
    async (side) => {
      await mountSide(side, 'Ketentuan', {
        printMode: true,
        student: {
          id: 77,
          name: 'Siswa Tanpa Foto',
          nis: 'TEST-077',
          kelas: 'XI Uji',
          birth: 'Aceh Besar, 7 Juli 2009',
          address: 'Alamat sintetis',
          photoUrl: null,
        },
      });

      const card = host?.querySelector<HTMLElement>('.kartu-siswa-preview');
      expect(card?.style.backgroundColor).toBe('rgb(255, 255, 255)');
      expect(card?.style.background).not.toContain('gradient');
    },
  );

  it('uses each student initial when a print-mode student has no photo', async () => {
    await mountSide('depan', '', {
      printMode: true,
      student: {
        id: 78,
        name: 'Siswa Demo',
        nis: 'TEST-078',
        kelas: 'XI Uji',
        birth: 'Aceh Besar, 7 Juli 2009',
        address: 'Alamat sintetis',
        photoUrl: null,
      },
    });

    expect(host?.querySelector('img[alt="Foto Siswa Demo"]')).toBeNull();
    expect(host?.textContent).toContain('SD');
    expect(host?.textContent).not.toContain('AP');
  });
});
