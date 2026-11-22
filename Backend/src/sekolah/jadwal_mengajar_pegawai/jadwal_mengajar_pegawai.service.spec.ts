import { JadwalMengajarPegawaiService } from './jadwal_mengajar_pegawai.service';

describe('JadwalMengajarPegawaiService', () => {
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
      findMany: jest.fn().mockResolvedValue([
        {
          id: 7,
          day: 'senin',
          start_time: '08:00',
          end_time: '09:30',
          subject: { name: 'Matematika' },
          kelas: { name: 'X IPA 1' },
          room: { name: 'Ruang 1' },
          created_at: new Date('2026-07-01T00:00:00.000Z'),
          updated_at: new Date('2026-07-01T00:00:00.000Z'),
        },
      ]),
      count: jest.fn().mockResolvedValue(1),
    },
  });

  it('filters the teacher schedule list by the resolved school year', async () => {
    const prisma = createPrisma([
      {
        id: 4,
        name: '2026/2027',
        start_date: new Date('2026-07-01T00:00:00.000Z'),
        end_date: new Date('2027-06-30T00:00:00.000Z'),
      },
    ]);
    const service = new JadwalMengajarPegawaiService(prisma as any);

    const result = await service.getJadwal(9, 1, 1, 10);

    expect(result).toMatchObject({
      total: 1,
      period_status: 'tersedia',
      academic_year: { id: 4 },
    });
    expect(prisma.subjectSchedule.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          sekolah_id: 1,
          pegawai_id: 9,
          tahun_ajaran_id: 4,
        },
        orderBy: [
          { day: 'asc' },
          { start_time: 'asc' },
          { id: 'asc' },
        ],
      }),
    );
  });

  it('returns an explicit empty period instead of mixing all years', async () => {
    const prisma = createPrisma([]);
    const service = new JadwalMengajarPegawaiService(prisma as any);

    const result = await service.getJadwal(9, 1);

    expect(result).toMatchObject({
      list: [],
      total: 0,
      period_status: 'tidak_ada_tahun_ajaran',
      academic_year: null,
    });
    expect(prisma.subjectSchedule.findMany).not.toHaveBeenCalled();
  });
});
