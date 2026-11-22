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
import { jadwalMataPelajaranService } from '../jadwal_mata_pelajaran';

const apiMock = api as unknown as {
  get: ReturnType<typeof vi.fn>;
  post: ReturnType<typeof vi.fn>;
  put: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
};

describe('jadwalMataPelajaranService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMock.get.mockResolvedValue({
      data: { data: { list: [], total: 0 } },
    });
    apiMock.post.mockResolvedValue({ data: { data: { id: 1 } } });
    apiMock.put.mockResolvedValue({ data: { data: { id: 1 } } });
    apiMock.delete.mockResolvedValue({ data: {} });
  });

  it('sends explicit year, class, pagination, and legacy filters', async () => {
    await jadwalMataPelajaranService.getAll('Matematika', 10, 2, {
      tahun_ajaran_id: 4,
      kelas_id: 7,
      day: 'senin',
    });
    await jadwalMataPelajaranService.getAll('', 10, 1, {
      belum_tahun_ajaran: true,
    });

    expect(apiMock.get).toHaveBeenNthCalledWith(1, '/jadwal-mata-pelajaran', {
      params: {
        search: 'Matematika',
        limit: 10,
        page: 2,
        tahun_ajaran_id: 4,
        kelas_id: 7,
        day: 'senin',
      },
    });
    expect(apiMock.get).toHaveBeenNthCalledWith(2, '/jadwal-mata-pelajaran', {
      params: {
        search: '',
        limit: 10,
        page: 1,
        belum_tahun_ajaran: true,
      },
    });
  });

  it('loads attendance choices from the selected class and date', async () => {
    await jadwalMataPelajaranService.getAttendanceOptions(7, '2026-11-23');

    expect(apiMock.get).toHaveBeenCalledWith(
      '/jadwal-mata-pelajaran/opsi-absensi',
      { params: { kelas_id: 7, tanggal: '2026-11-23' } },
    );
  });

  it('assigns a legacy schedule year without sending a replacement schedule', async () => {
    await jadwalMataPelajaranService.assignAcademicYear('12', 4);

    expect(apiMock.put).toHaveBeenCalledWith(
      '/jadwal-mata-pelajaran/12/tahun-ajaran',
      { tahun_ajaran_id: 4 },
    );
  });

  it('loads the admin day summary for one academic year', async () => {
    await jadwalMataPelajaranService.getDaySummary(4);

    expect(apiMock.get).toHaveBeenCalledWith(
      '/jadwal-mata-pelajaran/rekap-hari',
      { params: { tahun_ajaran_id: 4 } },
    );
  });
});
