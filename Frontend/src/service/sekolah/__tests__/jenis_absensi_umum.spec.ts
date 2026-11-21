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
import { jenisAbsensiUmumService } from '../jenis_absensi_umum';

const apiMock = api as unknown as {
  get: ReturnType<typeof vi.fn>;
  post: ReturnType<typeof vi.fn>;
  put: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
};

describe('jenisAbsensiUmumService', () => {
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
      data: { message: 'Jenis absensi umum berhasil dihapus.' },
    });
  });

  it('uses the tenant prefix client without duplicating /sekolah paths', async () => {
    await jenisAbsensiUmumService.getAll('Upacara', 10, 2);
    await jenisAbsensiUmumService.getById(7);

    expect(apiMock.get).toHaveBeenNthCalledWith(1, '/jenis-absensi-umum', {
      params: { search: 'Upacara', limit: 10, page: 2 },
    });
    expect(apiMock.get).toHaveBeenNthCalledWith(2, '/jenis-absensi-umum/7');
  });

  it('sends false status as a JSON boolean on create and update', async () => {
    await jenisAbsensiUmumService.create({
      name: 'Salat Duha',
      description: null,
      is_active: false,
    });
    await jenisAbsensiUmumService.update(3, {
      name: 'Salat Duha',
      description: null,
      is_active: false,
    });

    expect(apiMock.post).toHaveBeenCalledWith('/jenis-absensi-umum', {
      name: 'Salat Duha',
      description: null,
      is_active: false,
    });
    expect(apiMock.put).toHaveBeenCalledWith('/jenis-absensi-umum/3', {
      name: 'Salat Duha',
      description: null,
      is_active: false,
    });
  });
});
