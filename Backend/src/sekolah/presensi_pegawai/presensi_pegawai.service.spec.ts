import { PresensiService } from '../presensi/presensi.service';
import { PresensiPegawaiService } from './presensi_pegawai.service';

describe('PresensiPegawaiService school clock', () => {
  it('returns the school calendar date and time instead of device UTC values', async () => {
    const prisma = {
      sekolah: {
        findUnique: jest.fn().mockResolvedValue({
          timezone: 'Asia/Jayapura',
        }),
      },
    };
    const service = new PresensiPegawaiService(
      prisma as any,
      {} as PresensiService,
    );

    const clock = await service.getSchoolClock(
      10,
      new Date('2026-11-22T23:10:00.000Z'),
    );

    expect(clock).toEqual({
      timezone: 'Asia/Jayapura',
      date: '2026-11-23',
      time: '08:10',
      instant: '2026-11-22T23:10:00.000Z',
    });
  });
});
