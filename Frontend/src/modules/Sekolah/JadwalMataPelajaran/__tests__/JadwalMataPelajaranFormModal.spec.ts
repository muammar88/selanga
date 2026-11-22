import { createApp, nextTick, reactive, type App } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import JadwalMataPelajaranFormModal from '../components/JadwalMataPelajaranFormModal.vue';

vi.mock('@/service/sekolah/mata_pelajaran', () => ({
  mataPelajaranService: { getOptions: vi.fn() },
}));
vi.mock('@/service/sekolah/pegawai', () => ({
  pegawaiService: { getOptions: vi.fn() },
}));
vi.mock('@/service/sekolah/daftar_ruangan', () => ({
  daftarRuanganService: { getOptions: vi.fn() },
}));
vi.mock('@/service/sekolah/jadwal_mata_pelajaran', () => ({
  jadwalMataPelajaranService: {
    create: vi.fn(),
    getById: vi.fn(),
    update: vi.fn(),
  },
}));

import { daftarRuanganService } from '@/service/sekolah/daftar_ruangan';
import { jadwalMataPelajaranService } from '@/service/sekolah/jadwal_mata_pelajaran';
import { mataPelajaranService } from '@/service/sekolah/mata_pelajaran';
import { pegawaiService } from '@/service/sekolah/pegawai';

const subjectMock = mataPelajaranService as unknown as {
  getOptions: ReturnType<typeof vi.fn>;
};
const teacherMock = pegawaiService as unknown as {
  getOptions: ReturnType<typeof vi.fn>;
};
const roomMock = daftarRuanganService as unknown as {
  getOptions: ReturnType<typeof vi.fn>;
};
const scheduleMock = jadwalMataPelajaranService as unknown as {
  create: ReturnType<typeof vi.fn>;
  getById: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
};

async function settlePromises() {
  for (let index = 0; index < 10; index += 1) {
    await Promise.resolve();
  }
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

describe('JadwalMataPelajaranFormModal', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  beforeEach(() => {
    vi.clearAllMocks();
    subjectMock.getOptions.mockResolvedValue({
      data: [{ id: 1, name: 'Matematika' }],
    });
    teacherMock.getOptions.mockResolvedValue({
      data: [{ id: 2, name: 'Guru Satu', photo: null }],
    });
    roomMock.getOptions.mockResolvedValue({
      data: [{ id: 3, name: 'Ruang 1' }],
    });
  });

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
    document.body.innerHTML = '';
  });

  async function mountModal({
    mode = 'add',
    initialData = null,
    context = {
      tahun_ajaran_id: 4,
      tahun_ajaran_name: '2026/2027',
      kelas_id: 7,
      kelas_name: 'X IPA 1',
      level: 10,
      day: 'senin',
    },
  }: {
    mode?: 'add' | 'edit';
    initialData?: any;
    context?: any;
  } = {}) {
    const onSaved = vi.fn();
    const onClose = vi.fn();
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(JadwalMataPelajaranFormModal, {
      show: true,
      mode,
      initialData,
      context,
      onSaved,
      onClose,
    });
    app.mount(host);
    await settlePromises();
    return { onSaved, onClose };
  }

  async function choose(fieldId: string, optionLabel: string) {
    const field = document.querySelector<HTMLElement>(`#${fieldId}`);
    expect(field).not.toBeNull();
    field!.querySelector<HTMLElement>('div')!.click();
    await nextTick();
    const menu = document.querySelector<HTMLElement>('.dropdown-menu-teleport');
    expect(menu, `Dropdown ${fieldId} should open`).not.toBeNull();
    const option = Array.from(
      menu?.querySelectorAll<HTMLElement>('.max-h-48 > div') ?? [],
    ).find((item) => item.textContent?.trim() === optionLabel);
    expect(option, `${optionLabel}: ${menu?.textContent}`).not.toBeUndefined();
    option!.click();
    await nextTick();
  }

  async function fillAndSubmit() {
    await choose('schedule-subject', 'Matematika');
    await choose('schedule-teacher', 'Guru Satu');
    await choose('schedule-room', 'Ruang 1');

    const start = document.querySelector<HTMLInputElement>('#schedule-start-time');
    const end = document.querySelector<HTMLInputElement>('#schedule-end-time');
    start!.value = '08:00';
    start!.dispatchEvent(new Event('input', { bubbles: true }));
    end!.value = '09:30';
    end!.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();

    const form = document.querySelector<HTMLFormElement>('#base-modal-form');
    expect(form).not.toBeNull();
    form!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  }

  it('sends the fixed context and keeps the modal and values open after failure', async () => {
    const pending = deferred<never>();
    scheduleMock.create.mockReturnValue(pending.promise);
    const { onSaved } = await mountModal();

    await fillAndSubmit();
    const form = document.querySelector<HTMLFormElement>('#base-modal-form');
    form!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await settlePromises();

    expect(scheduleMock.create).toHaveBeenCalledTimes(1);
    expect(scheduleMock.create).toHaveBeenCalledWith({
      subject_id: 1,
      pegawai_id: 2,
      room_id: 3,
      day: 'senin',
      start_time: '08:00',
      end_time: '09:30',
      tahun_ajaran_id: 4,
      kelas_id: 7,
    });

    pending.reject({
      response: { data: { message: 'Jadwal bertabrakan dengan sesi lain.' } },
    });
    await settlePromises();

    expect(onSaved).not.toHaveBeenCalled();
    expect(document.querySelector<HTMLElement>('[role="dialog"]')).not.toBeNull();
    expect(
      document.querySelector<HTMLInputElement>('#schedule-start-time')?.value,
    ).toBe('08:00');
    expect(document.body.textContent).toContain(
      'Jadwal bertabrakan dengan sesi lain.',
    );
  });

  it('shows the selected year and class as immutable context', async () => {
    await mountModal();
    const text = document.body.textContent ?? '';
    expect(text).toContain('Tahun Ajaran');
    expect(text).toContain('2026/2027');
    expect(text).toContain('Level');
    expect(text).toContain('10');
    expect(text).toContain('Kelas');
    expect(text).toContain('X IPA 1');
    expect(text).toContain('Hari');
    expect(text).toContain('Senin');
    expect(document.querySelector('#schedule-class')).toBeNull();
    expect(document.querySelector('#schedule-day')).toBeNull();
  });

  it('uses the opening day snapshot even if live context changes before submit', async () => {
    const context = reactive({
      tahun_ajaran_id: 4,
      tahun_ajaran_name: '2026/2027',
      kelas_id: 7,
      kelas_name: 'X IPA 1',
      level: 10,
      day: 'senin',
    });
    scheduleMock.create.mockResolvedValue({ message: 'Success', data: {} });
    await mountModal({ context });

    context.day = 'selasa';
    await nextTick();
    await fillAndSubmit();
    await settlePromises();

    expect(scheduleMock.create).toHaveBeenCalledWith(
      expect.objectContaining({
        day: 'senin',
        tahun_ajaran_id: 4,
        kelas_id: 7,
      }),
    );
  });

  it('rejects an invalid add-day snapshot without creating a schedule', async () => {
    await mountModal({
      context: {
        tahun_ajaran_id: 4,
        tahun_ajaran_name: '2026/2027',
        kelas_id: 7,
        kelas_name: 'X IPA 1',
        level: 10,
        day: 'all',
      },
    });

    await fillAndSubmit();
    await settlePromises();

    expect(scheduleMock.create).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain(
      'Konteks tahun ajaran, kelas, atau hari tidak valid',
    );
  });

  it('shows the edited schedule day and keeps it out of the update payload', async () => {
    const initialData = {
      id: 15,
      subject_id: 1,
      pegawai_id: 2,
      tahun_ajaran_id: 4,
      kelas_id: 7,
      room_id: 3,
      day: 'selasa',
      level: 10,
      start_time: '10:00',
      end_time: '11:30',
      subject: { name: 'Matematika' },
      pegawai: { name: 'Guru Satu' },
      kelas: { name: 'X IPA 1', level: 10 },
      room: { name: 'Ruang 1' },
      tahunAjaran: { id: 4, name: '2026/2027' },
    };
    scheduleMock.getById.mockResolvedValue({ data: initialData });
    scheduleMock.update.mockResolvedValue({ message: 'Success', data: initialData });
    await mountModal({
      mode: 'edit',
      initialData,
      context: {
        tahun_ajaran_id: 4,
        tahun_ajaran_name: '2026/2027',
        kelas_id: 7,
        kelas_name: 'X IPA 1',
        level: 10,
        day: 'senin',
      },
    });

    expect(document.querySelector('#schedule-day')).toBeNull();
    expect(document.body.textContent).toContain('Selasa');
    expect(document.body.textContent).toContain('10');

    await fillAndSubmit();
    await settlePromises();

    expect(scheduleMock.update).toHaveBeenCalledWith(
      '15',
      expect.any(Object),
    );
    expect(scheduleMock.update.mock.calls[0][1]).not.toHaveProperty('day');
  });
});
