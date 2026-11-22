import { DashboardPegawaiService } from './dashboard_pegawai.service';

describe('DashboardPegawaiService', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(
      new Date('2026-11-22T01:00:00.000Z'),
    );
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.clearAllMocks();
  });

  const createPrisma = (years: any[]) => ({
    sekolah: {
      findUnique: jest.fn().mockResolvedValue({ timezone: 'Asia/Jakarta' }),
    },
    tahunAjaran: {
      findMany: jest.fn().mockResolvedValue(years),
    },
    subjectSchedule: {
      count: jest.fn().mockResolvedValue(3),
    },
    presensi: {
      count: jest.fn().mockResolvedValue(0),
      findFirst: jest.fn().mockResolvedValue(null),
      findMany: jest.fn().mockResolvedValue([]),
    },
    permit: {
      count: jest.fn().mockResolvedValue(0),
      findFirst: jest.fn().mockResolvedValue(null),
      findMany: jest.fn().mockResolvedValue([]),
    },
  });

  it('counts teaching sessions only in the current school year', async () => {
    const prisma = createPrisma([
      {
        id: 4,
        name: '2026/2027',
        start_date: new Date('2026-07-01T00:00:00.000Z'),
        end_date: new Date('2027-06-30T00:00:00.000Z'),
      },
    ]);
    const service = new DashboardPegawaiService(prisma as any);

    const result = await service.getDashboardStatsAndActivities(9, 1);

    expect(result.stats.sesiMengajar).toBe(3);
    expect(result.periode).toMatchObject({
      status: 'tersedia',
      academic_year: { id: 4 },
    });
    expect(prisma.subjectSchedule.count).toHaveBeenCalledWith({
      where: {
        pegawai_id: 9,
        sekolah_id: 1,
        tahun_ajaran_id: 4,
      },
    });
  });

  it('reports zero sessions when no year covers the school date', async () => {
    const prisma = createPrisma([]);
    const service = new DashboardPegawaiService(prisma as any);

    const result = await service.getDashboardStatsAndActivities(9, 1);

    expect(result.stats.sesiMengajar).toBe(0);
    expect(result.periode.status).toBe('tidak_ada_tahun_ajaran');
    expect(prisma.subjectSchedule.count).not.toHaveBeenCalled();
  });
});
