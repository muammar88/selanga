import { BadRequestException } from '@nestjs/common';
import { AttendanceEvaluation, PermitType } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  calculateDistanceMeters,
  isWithinAttendanceRadius,
} from 'src/sekolah/presensi_pegawai/employee-attendance.service';
import { MobileEmployeeAttendanceService } from './mobile-employee-attendance.service';

describe('MobileEmployeeAttendanceService', () => {
  const now = new Date('2026-11-21T01:00:00.000Z'); // 08:00 Asia/Jakarta
  const identity = {
    pegawai_id: 7,
    sekolah_id: 10,
    sekolah_uuid: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  };
  const prisma = {
    sekolah: { findFirst: jest.fn() },
    presensi: {
      findFirst: jest.fn(),
      upsert: jest.fn(),
      updateMany: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      groupBy: jest.fn(),
    },
    oneTimeHolliday: { findFirst: jest.fn() },
    annualHolliday: { findFirst: jest.fn() },
    permit: { findFirst: jest.fn(), findMany: jest.fn() },
    workDay: { findMany: jest.fn() },
    workTime: { findUnique: jest.fn() },
  };
  let service: MobileEmployeeAttendanceService;

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.sekolah.findFirst.mockResolvedValue({
      id: 10,
      uuid: identity.sekolah_uuid,
      timezone: 'Asia/Jakarta',
      name: 'Sekolah A',
      latitude: 4.695135,
      longitude: 96.759255,
      attendance_radius: 100,
    });
    prisma.presensi.findFirst.mockResolvedValue(null);
    prisma.oneTimeHolliday.findFirst.mockResolvedValue(null);
    prisma.annualHolliday.findFirst.mockResolvedValue(null);
    prisma.permit.findFirst.mockResolvedValue(null);
    prisma.workDay.findMany.mockResolvedValue([{ id: 1, name: 'Sabtu' }]);
    prisma.workTime.findUnique.mockResolvedValue({
      id: 4,
      start_check_in: '07:00',
      end_check_in: '09:00',
      start_check_out: '15:00',
      end_check_out: '17:00',
      scheduled_start_time: '08:00',
      late_tolerance_minutes: 15,
    });
    service = new MobileEmployeeAttendanceService(
      prisma as unknown as PrismaService,
    );
  });

  it('uses meter output and includes the exact radius boundary', () => {
    expect(calculateDistanceMeters(0, 0, 0, 0)).toBe(0);
    expect(calculateDistanceMeters(0, 0, 0, 0.001)).toBeGreaterThan(100);
    expect(isWithinAttendanceRadius(100, 100)).toBe(true);
    expect(isWithinAttendanceRadius(100.0001, 100)).toBe(false);
  });

  it('uses school time, work rules, and exposes an enabled check-in', async () => {
    const status = await service.getToday(identity, now);

    expect(status).toMatchObject({
      date: '2026-11-21',
      weekday: 'Sabtu',
      timezone: 'Asia/Jakarta',
      server_time_display: '08:00',
      check_in: null,
      check_out: null,
      work_schedule: {
        work_day_name: 'Sabtu',
        scheduled_start_time: '08:00',
      },
    });
    expect(status.capabilities.check_in).toMatchObject({
      allowed: true,
      reason_code: 'ready',
    });
    expect(status.capabilities.check_out).toMatchObject({
      allowed: false,
      reason_code: 'check_in_required',
    });
    expect(prisma.workTime.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          sekolah_id_work_day_id: {
            sekolah_id: 10,
            work_day_id: 1,
          },
        },
      }),
    );
  });

  it('derives holiday capability and permit information in the tenant scope', async () => {
    prisma.oneTimeHolliday.findFirst.mockResolvedValue({
      id: 3,
      desc: 'Hari besar sekolah',
    });
    prisma.permit.findFirst.mockResolvedValue({
      id: 8,
      type: PermitType.izin,
      start_permit_date: new Date('2026-11-20T00:00:00.000Z'),
      end_permit_date: new Date('2026-11-22T00:00:00.000Z'),
    });

    const status = await service.getToday(identity, now);

    expect(status.holiday?.description).toBe('Hari besar sekolah');
    expect(status.permit).toMatchObject({
      type: 'izin',
      label: 'Izin',
    });
    expect(status.capabilities.check_in.allowed).toBe(false);
    expect(status.capabilities.check_in.reason_code).toBe('holiday');
    expect(prisma.permit.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          sekolah_id: 10,
          pegawai_id: 7,
        }),
      }),
    );
  });

  it('creates check-in with the server timestamp and avoids overwrites', async () => {
    prisma.presensi.findFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        id: 22,
        check_in_time: now,
        check_out_time: null,
        attendance_evaluation: AttendanceEvaluation.ON_TIME,
        evaluation_reason: null,
        scheduled_start_time_snapshot: '08:00',
        late_tolerance_minutes_snapshot: 15,
        evaluation_timezone_snapshot: 'Asia/Jakarta',
      });

    const result = await service.checkIn(
      identity,
      {
        latitude: 4.695135,
        longitude: 96.759255,
        accuracy: 12,
        captured_at: now.toISOString(),
      },
      now,
    );

    expect(prisma.presensi.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          pegawai_id_presensi_date: {
            pegawai_id: 7,
            presensi_date: new Date('2026-11-21T00:00:00.000Z'),
          },
        },
        create: expect.objectContaining({
          sekolah_id: 10,
          pegawai_id: 7,
          check_in_time: now,
          check_in_latitude: 4.695135,
          check_in_longitude: 96.759255,
          attendance_evaluation: AttendanceEvaluation.ON_TIME,
          evaluation_timezone_snapshot: 'Asia/Jakarta',
        }),
        update: {},
      }),
    );
    expect(result.status.check_in?.at).toBe(now.toISOString());
  });

  it('returns the stored check-in when the same action is repeated', async () => {
    prisma.presensi.findFirst.mockResolvedValue({
      id: 22,
      check_in_time: now,
      check_out_time: null,
      attendance_evaluation: AttendanceEvaluation.ON_TIME,
      evaluation_reason: null,
      scheduled_start_time_snapshot: '08:00',
      late_tolerance_minutes_snapshot: 15,
      evaluation_timezone_snapshot: 'Asia/Jakarta',
    });

    const result = await service.checkIn(
      identity,
      {
        latitude: 4.695135,
        longitude: 96.759255,
        accuracy: 12,
        captured_at: '2026-11-21T02:00:00.000Z',
      },
      new Date('2026-11-21T02:00:00.000Z'),
    );

    expect(result.action.already_recorded).toBe(true);
    expect(result.status.check_in?.at).toBe(now.toISOString());
    expect(prisma.presensi.upsert).not.toHaveBeenCalled();
  });

  it('rejects check-out without a valid check-in', async () => {
    await expect(
      service.checkOut(
        identity,
        {
          latitude: 4.695135,
          longitude: 96.759255,
          accuracy: 12,
          captured_at: now.toISOString(),
        },
        now,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.presensi.updateMany).not.toHaveBeenCalled();
  });

  it('uses a conditional update so the first check-out timestamp is retained', async () => {
    prisma.presensi.findFirst
      .mockResolvedValueOnce({
        id: 22,
        check_in_time: now,
        check_out_time: null,
        attendance_evaluation: AttendanceEvaluation.ON_TIME,
        evaluation_reason: null,
        scheduled_start_time_snapshot: '08:00',
        late_tolerance_minutes_snapshot: 15,
        evaluation_timezone_snapshot: 'Asia/Jakarta',
      })
      .mockResolvedValueOnce({
        id: 22,
        check_in_time: now,
        check_out_time: new Date('2026-11-21T09:00:00.000Z'),
        attendance_evaluation: AttendanceEvaluation.ON_TIME,
        evaluation_reason: null,
        scheduled_start_time_snapshot: '08:00',
        late_tolerance_minutes_snapshot: 15,
        evaluation_timezone_snapshot: 'Asia/Jakarta',
      });
    prisma.presensi.updateMany.mockResolvedValue({ count: 1 });

    await service.checkOut(
      identity,
      {
        latitude: 4.6952,
        longitude: 96.7593,
        accuracy: 18,
        captured_at: '2026-11-21T09:00:00.000Z',
      },
      new Date('2026-11-21T09:00:00.000Z'),
    );

    expect(prisma.presensi.updateMany).toHaveBeenCalledWith({
      where: expect.objectContaining({
        sekolah_id: 10,
        pegawai_id: 7,
        check_in_time: { not: null },
        check_out_time: null,
      }),
      data: {
        check_out_time: new Date('2026-11-21T09:00:00.000Z'),
        check_out_latitude: 4.6952,
        check_out_longitude: 96.7593,
      },
    });
  });

  it.each([
    [
      'missing school location',
      { latitude: null, longitude: null, attendance_radius: null },
      'location_not_configured',
    ],
    [
      'zero radius',
      { attendance_radius: 0 },
      'location_not_configured',
    ],
    [
      'outside the configured radius',
      {},
      'outside_attendance_area',
    ],
  ])('rejects %s before writing', async (_label, schoolPatch, reasonCode) => {
    prisma.sekolah.findFirst.mockResolvedValue({
      id: 10,
      uuid: identity.sekolah_uuid,
      timezone: 'Asia/Jakarta',
      name: 'Sekolah A',
      latitude: 4.695135,
      longitude: 96.759255,
      attendance_radius: 100,
      ...schoolPatch,
    });

    await expect(
      service.checkIn(
        identity,
        {
          latitude: reasonCode === 'outside_attendance_area' ? 4.6962 : 4.695135,
          longitude: 96.759255,
          accuracy: 10,
          captured_at: now.toISOString(),
        },
        now,
      ),
    ).rejects.toMatchObject({
      response: expect.objectContaining({ reason_code: reasonCode }),
    });
    expect(prisma.presensi.upsert).not.toHaveBeenCalled();
  });

  it.each([
    [
      'stale location',
      { captured_at: '2026-11-21T00:58:59.000Z' },
      'location_stale',
    ],
    [
      'future location',
      { captured_at: '2026-11-21T01:00:31.000Z' },
      'location_from_future',
    ],
    [
      'poor accuracy',
      { accuracy: 100.01 },
      'location_accuracy_insufficient',
    ],
  ])('rejects %s before writing', async (_label, patch, reasonCode) => {
    await expect(
      service.checkIn(
        identity,
        {
          latitude: 4.695135,
          longitude: 96.759255,
          accuracy: 10,
          captured_at: now.toISOString(),
          ...patch,
        },
        now,
      ),
    ).rejects.toMatchObject({
      response: expect.objectContaining({ reason_code: reasonCode }),
    });
    expect(prisma.presensi.upsert).not.toHaveBeenCalled();
  });

  it('keeps history and summary scoped to the employee for the full month', async () => {
    prisma.presensi.findMany.mockResolvedValue([]);
    prisma.presensi.count.mockResolvedValueOnce(21).mockResolvedValueOnce(18);
    prisma.presensi.groupBy.mockResolvedValue([
      {
        attendance_evaluation: AttendanceEvaluation.ON_TIME,
        _count: { _all: 17 },
      },
      {
        attendance_evaluation: AttendanceEvaluation.LATE,
        _count: { _all: 2 },
      },
      {
        attendance_evaluation: AttendanceEvaluation.NOT_EVALUATED,
        _count: { _all: 2 },
      },
    ]);
    prisma.permit.findMany.mockResolvedValue([
      {
        id: 1,
        type: PermitType.izin,
        start_permit_date: new Date('2026-11-10T00:00:00.000Z'),
        end_permit_date: new Date('2026-11-11T00:00:00.000Z'),
      },
    ]);

    const result = await service.getHistory(
      identity,
      { month: '2026-11', page: 2, limit: 10 },
      now,
    );

    expect(prisma.presensi.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          sekolah_id: 10,
          pegawai_id: 7,
          presensi_date: {
            gte: new Date('2026-11-01T00:00:00.000Z'),
            lte: new Date('2026-11-30T00:00:00.000Z'),
          },
        },
        skip: 10,
        take: 10,
      }),
    );
    expect(result.summary).toMatchObject({
      total_records: 21,
      present: 19,
      late: 2,
      late_included_in_present: true,
      permit_days: { izin: 2 },
    });
  });
});
