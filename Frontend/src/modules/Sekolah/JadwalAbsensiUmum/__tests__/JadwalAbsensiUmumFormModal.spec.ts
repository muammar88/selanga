import { createApp, nextTick, type App } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import JadwalAbsensiUmumFormModal from '../components/JadwalAbsensiUmumFormModal.vue';

vi.mock('@/service/sekolah/jadwal_absensi_umum', () => ({
  jadwalAbsensiUmumService: {
    create: vi.fn(),
    update: vi.fn(),
  },
}));

import { jadwalAbsensiUmumService } from '@/service/sekolah/jadwal_absensi_umum';

const serviceMock = jadwalAbsensiUmumService as unknown as {
  create: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
};

const activeType = { id: 12, name: 'Salat', is_active: true };
const inactiveType = { id: 15, name: 'Kegiatan Lama', is_active: false };
const initialData = {
  id: 1,
  jenis_absensi_umum_id: 12,
  days_of_week: [4, 1],
  name: 'Salat Subuh',
  start_time: '04:30',
  tolerance_minutes: 0,
  end_time: '05:15',
  is_active: false,
  jenis_absensi_umum: activeType,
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

describe('JadwalAbsensiUmumFormModal', () => {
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

  function mountModal(
    overrides: {
      mode?: 'add' | 'edit';
      initialData?: typeof initialData | null;
      activeTypes?: (typeof activeType)[];
      typesLoading?: boolean;
      typesError?: string;
    } = {},
  ) {
    const onSaved = vi.fn();
    const onClose = vi.fn();
    const onRetryTypes = vi.fn();
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(JadwalAbsensiUmumFormModal, {
      show: true,
      mode: overrides.mode ?? 'edit',
      initialData: overrides.initialData === undefined ? initialData : overrides.initialData,
      activeTypes: overrides.activeTypes ?? [activeType],
      typesLoading: overrides.typesLoading ?? false,
      typesError: overrides.typesError ?? '',
      onSaved,
      onClose,
      onRetryTypes,
    });
    app.mount(host);
    return { onSaved, onClose, onRetryTypes };
  }

  async function submitCurrentForm() {
    await nextTick();
    const form = document.querySelector<HTMLFormElement>('#base-modal-form');
    expect(form).not.toBeNull();
    form!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  }

  it('keeps the form open and sends one request while a failed save is pending', async () => {
    const pending = deferred<never>();
    serviceMock.update.mockReturnValue(pending.promise);
    const { onSaved } = mountModal();

    await submitCurrentForm();
    await submitCurrentForm();

    expect(serviceMock.update).toHaveBeenCalledTimes(1);
    pending.reject({
      response: { data: { message: 'Jadwal sudah ada' } },
    });
    await settlePromises();

    const nameInput = document.querySelector<HTMLInputElement>('#jadwal-nama-sesi');
    const submitButton = Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(
      (button) => button.textContent?.includes('SIMPAN PERUBAHAN'),
    );

    expect(onSaved).not.toHaveBeenCalled();
    expect(nameInput?.isConnected).toBe(true);
    expect(nameInput?.value).toBe('Salat Subuh');
    expect(
      Array.from(document.querySelectorAll<HTMLInputElement>('fieldset input[type="checkbox"]'))
        .filter((checkbox) => checkbox.checked)
        .map((checkbox) => Number(checkbox.value)),
    ).toEqual([1, 4]);
    expect(document.body.textContent).toContain('Jadwal sudah ada');
    expect(submitButton?.disabled).toBe(false);
  });

  it('exposes a labelled modal dialog and moves focus into it', async () => {
    mountModal();
    await settlePromises();

    const dialog = document.querySelector<HTMLElement>('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog?.getAttribute('aria-modal')).toBe('true');
    expect(dialog?.getAttribute('aria-labelledby')).toBe('base-modal-form-title');
    expect(document.getElementById('base-modal-form-title')?.textContent).toContain(
      'Edit Jadwal Absensi Umum',
    );
    expect(document.activeElement).toBe(dialog);
    expect(document.querySelector('button[aria-label="Tutup modal"]')).not.toBeNull();
  });

  it('wraps Shift+Tab from the dialog container to the last control', async () => {
    mountModal();
    await settlePromises();

    const dialog = document.querySelector<HTMLElement>('[role="dialog"]');
    const submitButton = dialog?.querySelector<HTMLButtonElement>('button[type="submit"]');
    expect(dialog).not.toBeNull();
    expect(submitButton).not.toBeNull();
    expect(document.activeElement).toBe(dialog);

    const event = new KeyboardEvent('keydown', {
      key: 'Tab',
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    dialog!.dispatchEvent(event);
    await nextTick();

    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(submitButton);
  });

  it('sends zero and false values and emits saved only after success', async () => {
    const pending = deferred<{ message: string; data: typeof initialData }>();
    serviceMock.update.mockReturnValue(pending.promise);
    const { onSaved } = mountModal();

    await submitCurrentForm();
    expect(onSaved).not.toHaveBeenCalled();
    expect(serviceMock.update).toHaveBeenCalledWith(1, {
      jenis_absensi_umum_id: 12,
      days_of_week: [1, 4],
      name: 'Salat Subuh',
      start_time: '04:30',
      tolerance_minutes: 0,
      end_time: '05:15',
      is_active: false,
    });

    pending.resolve({ message: 'Success', data: initialData });
    await settlePromises();

    expect(onSaved).toHaveBeenCalledWith('Jadwal absensi umum berhasil diperbarui.');
  });

  it('renders seven native checkboxes and updates the group in one request', async () => {
    serviceMock.update.mockResolvedValue({ message: 'Success', data: initialData });
    mountModal();
    await settlePromises();

    const checkboxes = Array.from(
      document.querySelectorAll<HTMLInputElement>('fieldset input[type="checkbox"]'),
    );
    expect(checkboxes).toHaveLength(7);
    expect(checkboxes.every((checkbox) => checkbox.labels?.length === 1)).toBe(true);
    expect(
      checkboxes.filter((checkbox) => checkbox.checked).map((checkbox) => checkbox.value),
    ).toEqual(['1', '4']);
    expect(document.body.textContent).toContain('berlaku untuk semua hari yang dipilih');

    const tuesday = checkboxes.find((checkbox) => checkbox.value === '2');
    tuesday!.click();
    await submitCurrentForm();

    expect(serviceMock.update).toHaveBeenCalledTimes(1);
    expect(serviceMock.update).toHaveBeenCalledWith(1, {
      jenis_absensi_umum_id: 12,
      days_of_week: [1, 2, 4],
      name: 'Salat Subuh',
      start_time: '04:30',
      tolerance_minutes: 0,
      end_time: '05:15',
      is_active: false,
    });
  });

  it('shows a day-set error and does not write when every day is unchecked', async () => {
    mountModal();
    await settlePromises();

    const checkboxes = Array.from(
      document.querySelectorAll<HTMLInputElement>('fieldset input[type="checkbox"]'),
    );
    for (const checkbox of checkboxes) {
      if (checkbox.checked) {
        checkbox.click();
        await nextTick();
      }
    }
    await submitCurrentForm();

    expect(serviceMock.update).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain('Pilih minimal satu hari');
  });

  it('retains an inactive original type while editing', async () => {
    const inactiveSchedule = {
      ...initialData,
      jenis_absensi_umum_id: 15,
      jenis_absensi_umum: inactiveType,
    };
    serviceMock.update.mockResolvedValue({ message: 'Success', data: inactiveSchedule });
    mountModal({ initialData: inactiveSchedule, activeTypes: [activeType] });
    await nextTick();

    const typeSelect = document.querySelector<HTMLSelectElement>('#jadwal-jenis-absensi');
    expect(typeSelect?.value).toBe('15');
    expect(typeSelect?.textContent).toContain('Kegiatan Lama');
    expect(document.body.textContent).toContain('Jenis absensi ini sudah nonaktif');

    await submitCurrentForm();
    expect(serviceMock.update).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ jenis_absensi_umum_id: 15 }),
    );
  });

  it('prevents add when no active type is available', async () => {
    mountModal({ mode: 'add', initialData: null, activeTypes: [] });
    await nextTick();

    const submitButton = Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(
      (button) => button.textContent?.includes('TAMBAH JADWAL'),
    );

    expect(submitButton).toBeUndefined();
    expect(document.body.textContent).toContain('Belum ada jenis absensi aktif');
  });

  it('shows a distinct retry when master choices fail to load', async () => {
    const { onRetryTypes } = mountModal({
      mode: 'add',
      initialData: null,
      activeTypes: [],
      typesError: 'Gagal memuat jenis',
    });
    await nextTick();

    const retryButton = Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(
      (button) => button.textContent?.includes('Coba lagi'),
    );
    retryButton?.click();

    expect(onRetryTypes).toHaveBeenCalledTimes(1);
    expect(document.body.textContent).toContain('Gagal memuat jenis');
  });
});
