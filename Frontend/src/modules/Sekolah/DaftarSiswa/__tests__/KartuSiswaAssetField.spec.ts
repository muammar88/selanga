import { afterEach, describe, expect, it } from 'vitest';
import { createApp, nextTick, type App } from 'vue';
import KartuSiswaAssetField from '../components/KartuSiswaAssetField.vue';
import type { KartuSiswaAssetStatus } from '../pengaturanKartuSiswa';

describe('KartuSiswaAssetField', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
  });

  async function mountField(
    preview: string | null,
    options: {
      status?: KartuSiswaAssetStatus;
      errorMessage?: string;
      canRetry?: boolean;
      canRemove?: boolean;
      removeLabel?: string;
      onRetry?: () => void;
      onRemove?: () => void;
    } = {},
  ) {
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(KartuSiswaAssetField, {
      id: 'kartu-bg-depan',
      label: 'Latar depan',
      description: 'Gambar latar kartu.',
      preview,
      aspect: 'wide',
      status: options.status,
      errorMessage: options.errorMessage,
      canRetry: options.canRetry,
      canRemove: options.canRemove,
      removeLabel: options.removeLabel,
      onRetry: options.onRetry,
      onRemove: options.onRemove,
    });
    app.mount(host);
    await nextTick();
  }

  it('only shows the fallback when no asset preview exists', async () => {
    await mountField(null);

    expect(host?.querySelector('img[alt="Latar depan"]')).toBeNull();
    expect(host?.textContent).toContain('Belum ada gambar');
  });

  it('shows only the image when an asset preview exists', async () => {
    await mountField('blob:preview-kartu', { status: 'ready' });

    expect(host?.querySelector('img[alt="Latar depan"]')).not.toBeNull();
    expect(host?.textContent).not.toContain('Belum ada gambar');
  });

  it('announces loading without showing the empty fallback', async () => {
    await mountField(null, { status: 'loading' });

    expect(host?.textContent).toContain('Memuat gambar...');
    expect(host?.textContent).not.toContain('Belum ada gambar');
    expect(host?.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  it('shows the per-asset error and emits retry', async () => {
    let retryCount = 0;
    await mountField(null, {
      status: 'error',
      errorMessage: 'Gambar gagal dimuat.',
      canRetry: true,
      onRetry: () => {
        retryCount += 1;
      },
    });

    expect(host?.textContent).toContain('Gambar gagal dimuat.');
    expect(host?.textContent).not.toContain('Belum ada gambar');

    const retryButton = Array.from(host?.querySelectorAll('button') ?? []).find((button) =>
      button.textContent?.includes('Coba lagi'),
    );
    retryButton?.click();
    expect(retryCount).toBe(1);
  });

  it('exposes a side-specific accessible background removal control', async () => {
    let removeCount = 0;
    await mountField('blob:preview-kartu', {
      status: 'ready',
      canRemove: true,
      removeLabel: 'Hapus background depan',
      onRemove: () => {
        removeCount += 1;
      },
    });
    const removeButton = Array.from(host?.querySelectorAll('button') ?? []).find(
      (button) => button.textContent?.includes('Hapus background depan'),
    );

    expect(removeButton?.getAttribute('aria-label')).toBe('Hapus background depan');
    removeButton?.click();
    expect(removeCount).toBe(1);
  });
});
