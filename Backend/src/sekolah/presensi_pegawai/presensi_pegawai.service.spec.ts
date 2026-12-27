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

  it('does not label a check-out-only history row as present', async () => {
    const prisma = {
      presensi: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 31,
            presensi_date: new Date('2026-11-20T00:00:00.000Z'),
            check_in_time: null,
            check_in_latitude: null,
            check_in_longitude: null,
            check_out_time: new Date('2026-11-20T09:00:00.000Z'),
            attendance_evaluation: 'NOT_EVALUATED',
            evaluation_reason: 'Absen masuk belum tercatat',
            evaluation_timezone_snapshot: 'Asia/Jakarta',
          },
        ]),
      },
      permit: { findMany: jest.fn().mockResolvedValue([]) },
      sekolah: {
        findUnique: jest.fn().mockResolvedValue({ timezone: 'Asia/Jakarta' }),
      },
    };
    const service = new PresensiPegawaiService(
      prisma as any,
      {} as PresensiService,
    );

    const history = await service.getPresensiHistory(7, 10);

    expect(history).toEqual([
      expect.objectContaining({
        checkIn: '--:--',
        checkOut: '16:00',
        status: 'Tanpa Keterangan',
        evaluation_reason: 'Absen masuk belum tercatat',
      }),
    ]);
  });
});
