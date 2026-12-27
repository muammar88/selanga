import { createApp, nextTick } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import EmployeeAttendanceWorkspace from '@/components/Pegawai/EmployeeAttendanceWorkspace.vue';
import api from '@/service/api_pegawai';
import {
  BrowserLocationError,
  getBrowserAttendanceLocation,
} from '@/utils/employeeAttendanceLocation';

async function flushPromises() {
  await new Promise((resolve) => setTimeout(resolve, 0));
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
}

async function flushFakeTimers(ms = 0) {
  vi.advanceTimersByTime(ms);
  for (let index = 0; index < 6; index++) {
    await Promise.resolve();
  }
  await nextTick();
  vi.advanceTimersByTime(0);
  await Promise.resolve();
}

vi.mock('@/service/api_pegawai', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

vi.mock('@/utils/employeeAttendanceLocation', () => {
  class BrowserLocationError extends Error {
    constructor(
      public code: string,
      message: string,
    ) {
      super(message);
      this.name = 'BrowserLocationError';
    }
  }
  return {
    BrowserLocationError,
    getBrowserAttendanceLocation: vi.fn(),
  };
});

const today = {
  server_time: '2026-11-26T01:00:00.000Z',
  server_time_display: '08:00',
  timezone: 'Asia/Jakarta',
  date: '2026-11-26',
  weekday: 'Kamis',
  holiday: null,
  permit: null,
  work_schedule: {
    work_day_name: 'Kamis',
    start_check_in: '07:00',
    end_check_in: '09:00',
    start_check_out: '15:00',
    end_check_out: '17:00',
    scheduled_start_time: '08:00',
    late_tolerance_minutes: 15,
  },
  check_in: null,
  check_out: null,
  capabilities: {
    check_in: {
      allowed: true,
      reason_code: 'ready',
      reason: 'Absensi dapat dicatat sekarang.',
    },
    check_out: {
      allowed: false,
      reason_code: 'check_out_not_open',
      reason: 'Absensi pulang belum dibuka.',
    },
  },
  location: {
    configured: true,
    radius_meters: 100,
    required: true,
  },
};

const history = {
  server_time: '2026-11-26T01:00:00.000Z',
  timezone: 'Asia/Jakarta',
  month: '2026-11',
  items: [
    {
      id: 1,
      date: '2026-11-25',
      check_in: { display_time: '07:52' },
      check_out: { display_time: '16:03' },
      attendance_evaluation: 'ON_TIME',
      evaluation_label: 'Tepat waktu',
      evaluation_reason: null,
    },
  ],
  total: 1,
  page: 1,
  limit: 10,
  summary: {
    present: 1,
    late: 0,
    not_evaluated: 0,
    check_out_recorded: 1,
    permit_days: { izin: 0, sakit: 0, cuti_hamil: 0, dinas_luar: 0 },
  },
};

describe('EmployeeAttendanceWorkspace', () => {
  let todayPayload: any;

  beforeEach(() => {
    todayPayload = structuredClone(today);
    vi.mocked(api.get).mockImplementation(async (url) => {
      if (url === '/profil') {
        return {
          data: {
            data: {
              name: 'Pegawai Uji',
              nip: '19800101',
              jabatanSekolah: { name: 'Guru' },
              role: 'pegawai',
            },
          },
        } as any;
      }
      if (url === '/absensi/hari-ini') {
        return { data: { data: structuredClone(todayPayload) } } as any;
      }
      return { data: { data: history } } as any;
    });
    vi.mocked(getBrowserAttendanceLocation).mockResolvedValue({
      latitude: 4.695135,
      longitude: 96.759255,
      accuracy: 12,
      captured_at: '2026-11-26T01:00:00.000Z',
    });
    vi.mocked(api.post).mockResolvedValue({
      data: {
        data: {
          action: {
            type: 'check_in',
            success: true,
            already_recorded: false,
            verification: {
              distance_meters: 4.2,
              accuracy_meters: 12,
              radius_meters: 100,
            },
          },
          status: {
            ...today,
            check_in: {
              at: '2026-11-26T01:00:01.000Z',
              display_time: '08:00',
              attendance_evaluation: 'ON_TIME',
              evaluation_label: 'Tepat waktu',
              evaluation_reason: null,
            },
            capabilities: {
              check_in: {
                allowed: false,
                reason_code: 'already_recorded',
                reason: 'Absensi masuk hari ini sudah tercatat.',
              },
              check_out: {
                allowed: true,
                reason_code: 'ready',
                reason: 'Absensi pulang dapat dicatat sekarang.',
              },
            },
          },
        },
      },
    } as any);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  async function mountWorkspace() {
    const host = document.createElement('div');
    document.body.append(host);
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', component: { template: '<div />' } },
        { path: '/login-pegawai', component: { template: '<div />' } },
      ],
    });
    await router.push('/');
    const app = createApp(EmployeeAttendanceWorkspace);
    app.use(router);
    app.mount(host);
    return { app, host, router };
  }

  it('memuat status server lalu mengirim posisi baru untuk absen masuk', async () => {
    const { app, host } = await mountWorkspace();
    await flushPromises();

    expect(host.textContent).toContain('Pegawai Uji');
    expect(host.textContent?.replace(/\s+/g, ' ')).toContain(
      'Sesi pegawai aktif. Selamat datang di panel pegawai. Silakan akses layanan sesuai hak akses Anda.',
    );
    expect(host.textContent).not.toContain('audit log sistem');
    expect(host.textContent).toContain('Radius absensi');
    host.querySelector<HTMLButtonElement>('button.attendance-primary')!.click();
    await flushPromises();

    expect(getBrowserAttendanceLocation).toHaveBeenCalledWith(100);
    expect(api.post).toHaveBeenCalledWith('/absensi/masuk', {
      latitude: 4.695135,
      longitude: 96.759255,
      accuracy: 12,
      captured_at: '2026-11-26T01:00:00.000Z',
    });
    expect(host.textContent).toContain('Absensi masuk berhasil diverifikasi');
    expect(host.textContent).toContain('Jarak 4,2 m');
    app.unmount();
    host.remove();
  });

  it('memakai endpoint pulang saat jendela pulang dibuka tanpa check-in', async () => {
    todayPayload = {
      ...structuredClone(today),
      server_time: '2026-11-26T06:31:00.000Z',
      server_time_display: '13:31',
      capabilities: {
        check_in: {
          allowed: false,
          reason_code: 'check_in_window_closed',
          reason: 'Absensi masuk sudah berakhir.',
        },
        check_out: {
          allowed: true,
          reason_code: 'ready',
          reason: 'Absensi pulang dapat dicatat sekarang.',
        },
      },
    };
    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        data: {
          action: {
            type: 'check_out',
            success: true,
            already_recorded: false,
            verification: {
              distance_meters: 4.2,
              accuracy_meters: 12,
              radius_meters: 100,
            },
          },
          status: {
            ...todayPayload,
            check_in: null,
            check_out: {
              at: '2026-11-26T09:00:00.000Z',
              display_time: '16:00',
            },
            capabilities: {
              check_in: {
                allowed: false,
                reason_code: 'check_in_unavailable_after_check_out',
                reason:
                  'Absensi pulang sudah tercatat, tetapi absensi masuk belum tercatat.',
              },
              check_out: {
                allowed: false,
                reason_code: 'already_recorded',
                reason: 'Absensi pulang hari ini sudah tercatat.',
              },
            },
          },
        },
      },
    } as any);

    const { app, host } = await mountWorkspace();
    await flushPromises();

    expect(host.textContent).toContain('Belum absen masuk.');
    host.querySelector<HTMLButtonElement>('button.attendance-primary')!.click();
    await flushPromises();

    expect(api.post).toHaveBeenCalledWith('/absensi/pulang', {
      latitude: 4.695135,
      longitude: 96.759255,
      accuracy: 12,
      captured_at: '2026-11-26T01:00:00.000Z',
    });
    expect(host.textContent).toContain(
      'Absen pulang tercatat, absen masuk belum tercatat',
    );
    expect(host.textContent).toContain('Absensi pulang berhasil diverifikasi');
    expect(host.textContent).not.toContain('Absensi lengkap');
    expect(
      host.querySelector<HTMLButtonElement>('button.attendance-primary')!.disabled,
    ).toBe(true);
    app.unmount();
    host.remove();
  });

  it('tidak mengirim write ketika izin atau kualitas lokasi gagal', async () => {
    vi.mocked(getBrowserAttendanceLocation).mockRejectedValueOnce(
      new BrowserLocationError(
        'permission_denied',
        'Izin lokasi ditolak.',
      ),
    );
    const { app, host } = await mountWorkspace();
    await flushPromises();

    host.querySelector<HTMLButtonElement>('button.attendance-primary')!.click();
    await flushPromises();

    expect(api.post).not.toHaveBeenCalled();
    expect(host.querySelector('[role="alert"]')?.textContent).toContain(
      'Izin lokasi ditolak',
    );
    expect(
      host.querySelector<HTMLButtonElement>('button.attendance-primary')!.disabled,
    ).toBe(false);
    app.unmount();
    host.remove();
  });

  it('memanggil logout server lalu membersihkan state browser', async () => {
    localStorage.setItem('pegawai_data', '{"id":7}');
    localStorage.setItem('pegawai_token', 'legacy-token');
    const { app, host, router } = await mountWorkspace();
    await flushPromises();

    host.querySelector<HTMLButtonElement>('button.attendance-logout')!.click();
    await flushPromises();

    expect(api.post).toHaveBeenCalledWith(
      '/auth/logout',
      {},
      { timeout: 5_000 },
    );
    expect(localStorage.getItem('pegawai_data')).toBeNull();
    expect(localStorage.getItem('pegawai_token')).toBeNull();
    expect(router.currentRoute.value.path).toBe('/login-pegawai');
    app.unmount();
    host.remove();
  });

  it('mempertahankan sesi dan halaman ketika logout gagal', async () => {
    vi.mocked(api.post).mockRejectedValueOnce({
      isAxiosError: true,
      code: 'ECONNABORTED',
      message: 'timeout',
    });
    localStorage.setItem('pegawai_data', '{"id":7}');
    const { app, host, router } = await mountWorkspace();
    await flushPromises();

    host.querySelector<HTMLButtonElement>('button.attendance-logout')!.click();
    await flushPromises();

    expect(localStorage.getItem('pegawai_data')).toBe('{"id":7}');
    expect(router.currentRoute.value.path).toBe('/');
    expect(host.textContent).toContain('Logout belum berhasil');
    expect(
      host.querySelector<HTMLButtonElement>('button.attendance-logout')!.disabled,
    ).toBe(false);
    app.unmount();
    host.remove();
  });

  it('memuat ulang capability saat jadwal masuk dibuka', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-25T23:59:00.000Z'));
    todayPayload = {
      ...structuredClone(today),
      server_time: '2026-11-25T23:59:00.000Z',
      capabilities: {
        check_in: {
          allowed: false,
          reason_code: 'check_in_window_closed',
          reason: 'Absensi masuk hanya dapat dilakukan pukul 07:00-09:00.',
        },
        check_out: today.capabilities.check_out,
      },
    };
    const { app, host } = await mountWorkspace();
    await flushFakeTimers();

    expect(
      host.querySelector<HTMLButtonElement>('button.attendance-primary')!.disabled,
    ).toBe(true);
    todayPayload = {
      ...structuredClone(today),
      server_time: '2026-11-26T00:00:00.000Z',
    };

    await flushFakeTimers(61_000);

    expect(
      host.querySelector<HTMLButtonElement>('button.attendance-primary')!.disabled,
    ).toBe(false);
    expect(host.textContent).toContain('Absen masuk');
    app.unmount();
    host.remove();
  });

  it('memuat status baru saat tanggal sekolah berganti', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-26T16:59:30.000Z'));
    todayPayload = {
      ...structuredClone(today),
      server_time: '2026-11-26T16:59:30.000Z',
      check_in: {
        at: '2026-11-26T00:00:00.000Z',
        display_time: '07:00',
        attendance_evaluation: 'ON_TIME',
        evaluation_label: 'Tepat waktu',
        evaluation_reason: null,
      },
      check_out: {
        at: '2026-11-26T09:00:00.000Z',
        display_time: '16:00',
      },
      capabilities: {
        check_in: {
          allowed: false,
          reason_code: 'completed',
          reason: 'Absensi hari ini lengkap.',
        },
        check_out: {
          allowed: false,
          reason_code: 'completed',
          reason: 'Absensi hari ini lengkap.',
        },
      },
    };
    const { app, host } = await mountWorkspace();
    await flushFakeTimers();
    todayPayload = {
      ...structuredClone(today),
      server_time: '2026-11-26T17:00:00.000Z',
      date: '2026-11-27',
      weekday: 'Jumat',
    };

    await flushFakeTimers(31_000);

    expect(host.textContent).toContain('Jumat, 27 November 2026');
    expect(
      host.querySelector<HTMLButtonElement>('button.attendance-primary')!.disabled,
    ).toBe(false);
    app.unmount();
    host.remove();
  });

  it('mengunci aksi ketika status setelah timeout belum berhasil dimuat', async () => {
    let statusCalls = 0;
    vi.mocked(api.get).mockImplementation(async (url) => {
      if (url === '/profil') {
        return {
          data: {
            data: {
              name: 'Pegawai Uji',
              jabatanSekolah: { name: 'Guru' },
            },
          },
        } as any;
      }
      if (url === '/absensi/hari-ini') {
        statusCalls++;
        if (statusCalls >= 2) throw new Error('status unavailable');
        return { data: { data: structuredClone(todayPayload) } } as any;
      }
      return { data: { data: history } } as any;
    });
    vi.mocked(api.post).mockRejectedValueOnce({
      isAxiosError: true,
      code: 'ECONNABORTED',
      message: 'timeout',
    });
    const { app, host } = await mountWorkspace();
    await flushPromises();

    host.querySelector<HTMLButtonElement>('button.attendance-primary')!.click();
    await flushPromises();

    expect(host.textContent).toContain(
      'Hasil pengiriman belum diketahui dan status server gagal dimuat ulang',
    );
    expect(host.textContent).not.toContain('status terbaru berhasil dimuat ulang');
    expect(
      host.querySelector<HTMLButtonElement>('button.attendance-primary')!.disabled,
    ).toBe(true);
    expect(
      Array.from(host.querySelectorAll('button')).some((button) =>
        button.textContent?.includes('Muat status server'),
      ),
    ).toBe(true);
    app.unmount();
    host.remove();
  });

  it('membuka kembali aksi ketika status setelah timeout berhasil dimuat', async () => {
    vi.mocked(api.post).mockRejectedValueOnce({
      isAxiosError: true,
      code: 'ECONNABORTED',
      message: 'timeout',
    });
    const { app, host } = await mountWorkspace();
    await flushPromises();

    host.querySelector<HTMLButtonElement>('button.attendance-primary')!.click();
    await flushPromises();

    expect(host.textContent).toContain(
      'status terbaru berhasil dimuat ulang',
    );
    expect(host.textContent).toContain('Status server sudah dimuat ulang');
    expect(
      host.querySelector<HTMLButtonElement>('button.attendance-primary')!.disabled,
    ).toBe(false);
    expect(
      Array.from(host.querySelectorAll('button')).some((button) =>
        button.textContent?.includes('Muat status server'),
      ),
    ).toBe(false);
    app.unmount();
    host.remove();
  });
});
