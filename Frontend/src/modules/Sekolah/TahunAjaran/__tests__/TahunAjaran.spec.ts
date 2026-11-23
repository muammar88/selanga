import { createApp, h, nextTick, ref, type App } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/service/sekolah/tahun_ajaran', () => ({
  tahunAjaranService: {
    getAll: vi.fn(),
    getAllOption: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

import { tahunAjaranService } from '@/service/sekolah/tahun_ajaran';
import TahunAjaran from '../TahunAjaran.vue';
import TahunAjaranFormModal from '../components/TahunAjaranFormModal.vue';

const serviceMock = tahunAjaranService as unknown as {
  getAll: ReturnType<typeof vi.fn>;
  getById: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
};

const initialRows = [
  {
    id: 1,
    name: '2025/2026',
    start_date: '2025-07-01',
    end_date: '2026-06-30',
    active: false,
  },
  {
    id: 2,
    name: '2026/2027',
    start_date: '2026-07-01',
    end_date: '2027-06-30',
    active: true,
  },
];

const activatedRows = initialRows.map((row) => ({
  ...row,
  active: row.id === 1,
}));

const listResponse = (list: typeof initialRows) => ({
  data: { list, total: list.length },
});

async function settlePromises() {
  for (let index = 0; index < 8; index += 1) {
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

describe('TahunAjaran view', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  beforeEach(() => {
    vi.clearAllMocks();
    serviceMock.getAll.mockResolvedValue(listResponse(initialRows));
    serviceMock.update.mockResolvedValue({ data: activatedRows[0] });
  });

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
    document.body.innerHTML = '';
  });

  async function mountView() {
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(TahunAjaran);
    app.mount(host);
    await settlePromises();
  }

  it('renders an accessible status switch for every row', async () => {
    await mountView();

    const switchInput = document.querySelector<HTMLInputElement>('#toggle-tahun-ajaran-1');
    expect(switchInput).not.toBeNull();
    expect(switchInput?.checked).toBe(false);
    expect(switchInput?.getAttribute('aria-label')).toContain('2025/2026: Nonaktif');
    expect(switchInput?.closest('td')?.textContent).toContain('Nonaktif');
    expect(switchInput?.nextElementSibling?.className).toContain('peer-focus-visible:ring-2');
    switchInput?.focus();
    expect(document.activeElement).toBe(switchInput);
  });

  it('sends the explicit target boolean and refreshes all rows after success', async () => {
    serviceMock.getAll
      .mockResolvedValueOnce(listResponse(initialRows))
      .mockResolvedValueOnce(listResponse(activatedRows));
    await mountView();

    const switchInput = document.querySelector<HTMLInputElement>('#toggle-tahun-ajaran-1');
    switchInput?.click();
    await settlePromises();

    expect(serviceMock.update).toHaveBeenCalledWith('1', { active: true });
    expect(serviceMock.getAll).toHaveBeenCalledTimes(2);
    expect(document.querySelector<HTMLInputElement>('#toggle-tahun-ajaran-1')?.checked).toBe(true);
    expect(document.querySelector<HTMLInputElement>('#toggle-tahun-ajaran-2')?.checked).toBe(false);
  });

  it('blocks overlapping status mutations while the first request is pending', async () => {
    const pending = deferred<{ data: (typeof activatedRows)[0] }>();
    serviceMock.update.mockReturnValueOnce(pending.promise);
    serviceMock.getAll
      .mockResolvedValueOnce(listResponse(initialRows))
      .mockResolvedValueOnce(listResponse(activatedRows));
    await mountView();

    const switchInput = document.querySelector<HTMLInputElement>('#toggle-tahun-ajaran-1');
    switchInput?.click();
    await nextTick();

    expect(switchInput?.disabled).toBe(true);
    switchInput?.click();
    expect(serviceMock.update).toHaveBeenCalledTimes(1);

    pending.resolve({ data: activatedRows[0] });
    await settlePromises();
  });

  it('distinguishes a saved status from a failed list refresh', async () => {
    serviceMock.getAll
      .mockResolvedValueOnce(listResponse(initialRows))
      .mockRejectedValueOnce(new Error('offline'));
    await mountView();

    document.querySelector<HTMLInputElement>('#toggle-tahun-ajaran-1')?.click();
    await settlePromises();

    const alert = document.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('Status tahun ajaran sudah tersimpan');
    expect(alert?.textContent).toContain('Muat ulang');
    expect(
      document.querySelector<HTMLInputElement>('#toggle-tahun-ajaran-1')
        ?.checked,
    ).toBe(true);
  });

  it('starts add mode active by default', async () => {
    const show = ref(false);
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({
      render: () =>
        h(TahunAjaranFormModal, {
          show: show.value,
          mode: 'add',
          initialData: null,
          loading: false,
        }),
    });
    app.mount(host);
    show.value = true;
    await settlePromises();

    expect(document.querySelector<HTMLInputElement>('#tahun-ajaran-active')?.checked).toBe(true);
  });

  it('preserves false when editing and sends it explicitly', async () => {
    serviceMock.getById.mockResolvedValue({
      data: { ...initialRows[0], active: false },
    });
    const show = ref(false);
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({
      render: () =>
        h(TahunAjaranFormModal, {
          show: show.value,
          mode: 'edit',
          initialData: initialRows[0],
          loading: false,
        }),
    });
    app.mount(host);
    show.value = true;
    await settlePromises();

    const activeInput = document.querySelector<HTMLInputElement>('#tahun-ajaran-active');
    expect(activeInput?.checked).toBe(false);

    const submitButton = Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(
      (button) => button.textContent?.includes('PERBAHARUI TAHUN AJARAN'),
    );
    submitButton?.click();
    await settlePromises();

    expect(serviceMock.update).toHaveBeenCalledWith(
      '1',
      expect.objectContaining({ active: false }),
    );
  });
});
