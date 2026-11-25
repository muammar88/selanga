import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/service/api_sekolah', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

import api from '@/service/api_sekolah';
import { jadwalAbsensiUmumService } from '../jadwal_absensi_umum';
import { jenisAbsensiUmumService } from '../jenis_absensi_umum';

const apiMock = api as unknown as {
  get: ReturnType<typeof vi.fn>;
  post: ReturnType<typeof vi.fn>;
  put: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
};

describe('jadwalAbsensiUmumService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMock.get.mockResolvedValue({
      data: { message: 'Success', data: { list: [], total: 0 } },
    });
    apiMock.post.mockResolvedValue({
      data: { message: 'Success', data: { id: 1 } },
    });
    apiMock.put.mockResolvedValue({
      data: { message: 'Success', data: { id: 1 } },
    });
    apiMock.delete.mockResolvedValue({
      data: { message: 'Jadwal absensi umum berhasil dihapus.' },
    });
  });

  it('uses tenant-relative paths and preserves explicit false filters', async () => {
    await jadwalAbsensiUmumService.getAll({
      search: 'Salat',
      page: 2,
      limit: 10,
      day_of_week: 1,
      jenis_absensi_umum_id: 12,
      is_active: false,
    });
    await jadwalAbsensiUmumService.getById(7);

    expect(apiMock.get).toHaveBeenNthCalledWith(1, '/jadwal-absensi-umum', {
      params: {
        search: 'Salat',
        page: 2,
        limit: 10,
        day_of_week: 1,
        jenis_absensi_umum_id: 12,
        is_active: false,
      },
    });
    expect(apiMock.get).toHaveBeenNthCalledWith(2, '/jadwal-absensi-umum/7');
  });

  it('sends zero tolerance and false status without truthy fallbacks', async () => {
    const payload = {
      jenis_absensi_umum_id: 12,
      days_of_week: [1],
      name: 'Salat Subuh',
      start_time: '04:30',
      tolerance_minutes: 0,
      end_time: '05:15',
      is_active: false,
    };

    await jadwalAbsensiUmumService.create(payload);
    await jadwalAbsensiUmumService.update(3, payload);
    await jadwalAbsensiUmumService.delete(3);

    expect(apiMock.post).toHaveBeenCalledWith('/jadwal-absensi-umum', payload);
    expect(apiMock.put).toHaveBeenCalledWith('/jadwal-absensi-umum/3', payload);
    expect(apiMock.delete).toHaveBeenCalledWith('/jadwal-absensi-umum/3');
  });

  it('requests active master choices with validated pagination', async () => {
    await jenisAbsensiUmumService.getAll(undefined, 100, 2, true);

    expect(apiMock.get).toHaveBeenCalledWith('/jenis-absensi-umum', {
      params: {
        search: undefined,
        limit: 100,
        page: 2,
        is_active: true,
      },
    });
  });
});
