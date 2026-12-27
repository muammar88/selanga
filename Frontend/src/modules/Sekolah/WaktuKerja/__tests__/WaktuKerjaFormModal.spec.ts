import { createApp, h, nextTick, ref, type App } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/service/sekolah/waktu_kerja', () => ({
  waktuKerjaService: {
    getAll: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    getHariOptions: vi.fn(),
  },
}));

import { waktuKerjaService } from '@/service/sekolah/waktu_kerja';
import WaktuKerja from '../WaktuKerja.vue';
import WaktuKerjaFormModal from '../components/WaktuKerjaFormModal.vue';

const service = waktuKerjaService as unknown as {
  getAll: ReturnType<typeof vi.fn>;
  getById: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
  getHariOptions: ReturnType<typeof vi.fn>;
};

const validSchedule = {
  id: 1,
  work_day_id: 1,
  start_check_in: '08:00',
  end_check_in: '13:30',
  start_check_out: '13:31',
  end_check_out: '23:30',
  scheduled_start_time: '08:00',
  late_tolerance_minutes: 15,
  is_complete: true,
  schedule_valid: true,
  schedule_invalid_reason_code: null,
  schedule_invalid_reason: null,
  waktuHari: { id: 1, name: 'Minggu' },
};

const legacyOverlap = {
  ...validSchedule,
  start_check_out: '10:30',
  is_complete: false,
  schedule_valid: false,
  schedule_invalid_reason_code: 'work_time_overlap',
  schedule_invalid_reason:
    'Rentang absen masuk dan pulang bertumpang tindih. Rentang absen pulang harus dimulai setelah batas akhir absen masuk.',
};

async function settlePromises() {
  for (let index = 0; index < 10; index += 1) {
    await Promise.resolve();
  }
  await nextTick();
}

function setInput(selector: string, value: string) {
  const input = document.querySelector<HTMLInputElement>(selector);
  expect(input).not.toBeNull();
  input!.value = value;
  input!.dispatchEvent(new Event('input', { bubbles: true }));
}

function findSubmit(label: string) {
  return Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(
    (button) => button.type === 'submit' && button.textContent?.includes(label),
  );
}

describe('WaktuKerja form', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  beforeEach(() => {
    vi.clearAllMocks();
    service.getHariOptions.mockResolvedValue({
      data: [{ id: 1, name: 'Minggu' }],
    });
    service.getById.mockResolvedValue({ data: structuredClone(validSchedule) });
    service.create.mockResolvedValue({ data: validSchedule });
    service.update.mockResolvedValue({ data: validSchedule });
  });

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
    document.body.innerHTML = '';
  });

  async function mountModal(mode: 'add' | 'edit', initialData: Record<string, unknown> | null) {
    const show = ref(false);
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({
      render: () =>
        h(WaktuKerjaFormModal, {
          show: show.value,
          mode,
          initialData,
          loading: false,
        }),
    });
    app.mount(host);
    show.value = true;
    await settlePromises();
  }

  it('uses a non-overlapping valid default when activating a work day', async () => {
    await mountModal('add', { work_day_id: 1 });

    expect(document.querySelector<HTMLInputElement>('#start_check_in')?.value).toBe('08:00');
    expect(document.querySelector<HTMLInputElement>('#end_check_in')?.value).toBe('13:30');
    expect(document.querySelector<HTMLInputElement>('#start_check_out')?.value).toBe('13:31');

    findSubmit('AKTIFKAN')?.click();
    await settlePromises();

    expect(service.create).toHaveBeenCalledWith({
      work_day_id: 1,
      scheduled_start_time: '08:00',
      late_tolerance_minutes: 0,
      start_check_in: '08:00',
      end_check_in: '13:30',
      start_check_out: '13:31',
      end_check_out: '23:30',
    });
  });

  it('marks a legacy overlap and blocks saving an overlapping edit without losing the draft', async () => {
    service.getById.mockResolvedValue({ data: structuredClone(legacyOverlap) });
    await mountModal('edit', legacyOverlap);

    expect(document.querySelector('[role="alert"]')?.textContent).toContain('bertumpang tindih');
    expect(document.querySelector<HTMLInputElement>('#start_check_out')?.value).toBe('10:30');

    setInput('#start_check_out', '12:00');
    await nextTick();
    findSubmit('SIMPAN PERUBAHAN')?.click();
    await settlePromises();

    expect(service.update).not.toHaveBeenCalled();
    expect(document.querySelector('[role="alert"]')?.textContent).toContain('bertumpang tindih');
    expect(document.querySelector<HTMLInputElement>('#start_check_out')?.value).toBe('12:00');
  });

  it('submits a valid repair and preserves the draft when backend validation fails', async () => {
    const updated = {
      ...legacyOverlap,
      start_check_out: '13:31',
      end_check_out: '23:30',
    };
    service.getById.mockResolvedValue({ data: structuredClone(legacyOverlap) });
    service.update
      .mockRejectedValueOnce({
        response: {
          data: {
            message: 'Rentang absen pulang harus dimulai setelah batas akhir absen masuk.',
            reason_code: 'work_time_overlap',
            field: 'start_check_out',
          },
        },
      })
      .mockResolvedValueOnce({ data: updated });
    await mountModal('edit', legacyOverlap);

    setInput('#start_check_out', '13:31');
    setInput('#end_check_out', '23:30');
    await nextTick();
    findSubmit('SIMPAN PERUBAHAN')?.click();
    await settlePromises();

    expect(service.update).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[role="alert"]')?.textContent).toContain(
      'harus dimulai setelah batas akhir',
    );
    expect(document.querySelector<HTMLInputElement>('#start_check_out')?.value).toBe('13:31');

    findSubmit('SIMPAN PERUBAHAN')?.click();
    await settlePromises();
    expect(service.update).toHaveBeenCalledTimes(2);
  });

  it('marks a saved legacy overlap in the schedule list', async () => {
    service.getAll.mockResolvedValue({
      data: { list: [legacyOverlap, validSchedule], total: 2 },
    });
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(WaktuKerja);
    app.mount(host);
    await settlePromises();

    expect(document.body.textContent).toContain('Jadwal tidak valid');
    expect(document.body.textContent).toContain('bertumpang tindih');
    expect(service.update).not.toHaveBeenCalled();
  });
});
