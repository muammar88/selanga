import { createApp, nextTick, type App } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import JenisAbsensiUmumFormModal from '../components/JenisAbsensiUmumFormModal.vue';

vi.mock('@/service/sekolah/jenis_absensi_umum', () => ({
  jenisAbsensiUmumService: {
    create: vi.fn(),
    update: vi.fn(),
  },
}));

import { jenisAbsensiUmumService } from '@/service/sekolah/jenis_absensi_umum';

const serviceMock = jenisAbsensiUmumService as unknown as {
  create: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
};

const initialData = {
  id: 1,
  name: 'Upacara Senin',
  description: 'Kegiatan mingguan',
  is_active: true,
  created_at: '21 November 2026 08:00',
  updated_at: '21 November 2026 08:00',
};

async function settlePromises() {
  await Promise.resolve();
  await Promise.resolve();
  await nextTick();
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

describe('JenisAbsensiUmumFormModal', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
  });

  function mountModal() {
    const onSaved = vi.fn();
    const onClose = vi.fn();
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(JenisAbsensiUmumFormModal, {
      show: true,
      mode: 'edit',
      initialData,
      onSaved,
      onClose,
    });
    app.mount(host);
    return { onSaved, onClose };
  }

  async function submitCurrentForm() {
    await nextTick();
    const form = document.querySelector<HTMLFormElement>('#base-modal-form');
    expect(form).not.toBeNull();
    form!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  }

  it('keeps the form open and sends only one request while a failed save is pending', async () => {
    const pending = deferred<never>();
    serviceMock.update.mockReturnValue(pending.promise);
    const { onSaved } = mountModal();

    await submitCurrentForm();
    await submitCurrentForm();

    expect(serviceMock.update).toHaveBeenCalledTimes(1);
    pending.reject({
      response: { data: { message: 'Nama sudah digunakan' } },
    });
    await settlePromises();

    const nameInput = document.querySelector<HTMLInputElement>('#jenis-absensi-umum-name');
    const submitButton = Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(
      (button) => button.textContent?.includes('SIMPAN PERUBAHAN'),
    );

    expect(onSaved).not.toHaveBeenCalled();
    expect(nameInput?.isConnected).toBe(true);
    expect(nameInput?.value).toBe('Upacara Senin');
    expect(document.body.textContent).toContain('Nama sudah digunakan');
    expect(submitButton?.disabled).toBe(false);
  });

  it('emits saved only after the update succeeds and preserves false status', async () => {
    const pending = deferred<{
      message: string;
      data: typeof initialData;
    }>();
    serviceMock.update.mockReturnValue(pending.promise);
    const { onSaved } = mountModal();

    const activeInput = document.querySelector<HTMLInputElement>('#jenis-absensi-umum-active');
    activeInput!.checked = false;
    activeInput!.dispatchEvent(new Event('change', { bubbles: true }));

    await submitCurrentForm();
    expect(onSaved).not.toHaveBeenCalled();
    expect(serviceMock.update).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ is_active: false }),
    );

    pending.resolve({
      message: 'Success',
      data: { ...initialData, is_active: false },
    });
    await settlePromises();

    expect(onSaved).toHaveBeenCalledWith('Jenis absensi umum berhasil diperbarui.');
  });
});
