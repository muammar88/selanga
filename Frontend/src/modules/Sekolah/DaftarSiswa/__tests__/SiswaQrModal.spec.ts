import { createApp, nextTick, type App } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SiswaQrModal from '../components/SiswaQrModal.vue';

vi.mock('@/utils/qr-code', () => ({
  renderQrDataUrl: vi.fn(),
}));

vi.mock('@/service/sekolah/siswa', () => ({
  siswaService: {
    getQr: vi.fn(),
  },
}));

import { siswaService } from '@/service/sekolah/siswa';
import { renderQrDataUrl } from '@/utils/qr-code';

const qrToDataUrl = renderQrDataUrl as ReturnType<typeof vi.fn>;

const siswaServiceMock = siswaService as unknown as {
  getQr: ReturnType<typeof vi.fn>;
};
async function settlePromises() {
  await Promise.resolve();
  await Promise.resolve();
  await nextTick();
}

describe('SiswaQrModal', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  beforeEach(() => {
    vi.clearAllMocks();
    qrToDataUrl.mockResolvedValue('data:image/png;base64,qr');
  });

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
  });

  function mountModal() {
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(SiswaQrModal, {
      show: true,
      siswa: { id: 9, name: 'Siti Aminah', nis: '081' },
      onClose: vi.fn(),
    });
    app.mount(host);
  }

  it('meminta QR server dan membuat gambar dari payload berversi', async () => {
    siswaServiceMock.getQr.mockResolvedValue({
      data: {
        siswa_id: 9,
        name: 'Siti Aminah',
        nis: '081',
        format: 'selanga:student:v1',
        qr_payload:
          'selanga:student:v1:11111111-1111-4111-8111-111111111111',
      },
    });

    mountModal();
    await settlePromises();
    await settlePromises();

    expect(siswaServiceMock.getQr).toHaveBeenCalledWith(9);
    expect(qrToDataUrl).toHaveBeenCalledWith(
      'selanga:student:v1:11111111-1111-4111-8111-111111111111',
    );
    expect(document.body.textContent).toContain('Siti Aminah');
    expect(document.querySelector<HTMLImageElement>('img')?.src).toContain(
      'data:image/png;base64,qr',
    );
  });

  it('menampilkan pesan server tanpa membuat gambar saat tenant ditolak', async () => {
    siswaServiceMock.getQr.mockRejectedValue({
      response: { data: { message: 'Siswa tidak ditemukan pada sekolah ini' } },
    });

    mountModal();
    await settlePromises();

    expect(qrToDataUrl).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain(
      'Siswa tidak ditemukan pada sekolah ini',
    );
  });
});
