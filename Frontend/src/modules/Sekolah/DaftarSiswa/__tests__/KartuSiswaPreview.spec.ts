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

  async function mountSide(side: 'depan' | 'belakang', content = 'Ketentuan dari pengaturan') {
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
});
