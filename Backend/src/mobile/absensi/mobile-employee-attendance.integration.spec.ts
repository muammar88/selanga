import { randomUUID } from 'crypto';
import { PrismaClient } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { MobileEmployeeAttendanceService } from './mobile-employee-attendance.service';

const integrationUrl =
  process.env.MOBILE_ATTENDANCE_INTEGRATION_DATABASE_URL?.trim();
const describeIntegration = integrationUrl ? describe : describe.skip;

describeIntegration('Mobile employee attendance PostgreSQL integration', () => {
  const prisma = new PrismaClient({
    datasourceUrl: integrationUrl,
  });
  const service = new MobileEmployeeAttendanceService(
    prisma as unknown as PrismaService,
  );
  const nowCheckIn = new Date('2026-11-21T01:05:00.000Z');
  const nowCheckOut = new Date('2026-11-21T09:00:00.000Z');
  let siteId: number;
  let schoolId: number;
  let workDayId: number;
  let pegawaiId: number;
  let identity: {
    pegawai_id: number;
    sekolah_id: number;
    sekolah_uuid: string;
  };

  beforeAll(async () => {
    await prisma.$connect();
    const suffix = randomUUID().slice(0, 8);
    const site = await prisma.site.create({
      data: {
        name: `Mobile attendance integration ${suffix}`,
        type: 'sekolah',
      },
    });
    siteId = site.id;
    const school = await prisma.sekolah.create({
      data: {
        site_id: site.id,
        uuid: randomUUID(),
        name: 'Sekolah Integrasi',
        username: `mobile-attendance-${suffix}`,
        password: 'not-used',
        timezone: 'Asia/Jakarta',
        latitude: 4.695135,
        longitude: 96.759255,
        attendance_radius: 100,
      },
    });
    schoolId = school.id;
    const jabatan = await prisma.jabatanSekolah.create({
      data: { sekolah_id: school.id, name: 'Guru' },
    });
    const pegawai = await prisma.pegawai.create({
      data: {
        sekolah_id: school.id,
        jabatan_id: jabatan.id,
        name: 'Pegawai Integrasi',
        username: `attendance-employee-${suffix}`,
        password: 'not-used',
        gender: 'laki_laki',
        status_pegawai: 'honorer',
        status_aktif: 'aktif',
      },
    });
    pegawaiId = pegawai.id;
    const workDay = await prisma.workDay.create({
      data: { name: 'Sabtu' },
    });
    workDayId = workDay.id;
    await prisma.workTime.create({
      data: {
        sekolah_id: school.id,
        work_day_id: workDay.id,
        start_check_in: '07:00',
        end_check_in: '09:00',
        start_check_out: '15:00',
        end_check_out: '17:00',
        scheduled_start_time: '08:00',
        late_tolerance_minutes: 15,
      },
    });
    identity = {
      pegawai_id: pegawai.id,
      sekolah_id: school.id,
      sekolah_uuid: school.uuid,
    };
  });

  afterAll(async () => {
    try {
      if (schoolId) {
        await prisma.presensi.deleteMany({ where: { sekolah_id: schoolId } });
        await prisma.workTime.deleteMany({ where: { sekolah_id: schoolId } });
        await prisma.pegawai.deleteMany({ where: { sekolah_id: schoolId } });
        await prisma.jabatanSekolah.deleteMany({
          where: { sekolah_id: schoolId },
        });
        await prisma.sekolah.delete({ where: { id: schoolId } });
      }
      if (workDayId) {
        await prisma.workDay.delete({ where: { id: workDayId } });
      }
      if (siteId) {
        await prisma.site.delete({ where: { id: siteId } });
      }
    } finally {
      await prisma.$disconnect();
    }
  });

  it('serializes parallel check-in and preserves the first timestamp', async () => {
    const results = await Promise.all([
      service.checkIn(
        identity,
        {
          latitude: 4.695135,
          longitude: 96.759255,
          accuracy: 12,
          captured_at: nowCheckIn.toISOString(),
        },
        nowCheckIn,
      ),
      service.checkIn(
        identity,
        {
          latitude: 4.6952,
          longitude: 96.7593,
          accuracy: 15,
          captured_at: nowCheckIn.toISOString(),
        },
        nowCheckIn,
      ),
    ]);
    const records = await prisma.presensi.findMany({
      where: {
        sekolah_id: schoolId,
        pegawai_id: pegawaiId,
        presensi_date: new Date('2026-11-21T00:00:00.000Z'),
      },
    });

    expect(records).toHaveLength(1);
    expect(records[0].check_in_time?.toISOString()).toBe(
      nowCheckIn.toISOString(),
    );
    expect([
      [4.695135, 96.759255],
      [4.6952, 96.7593],
    ]).toContainEqual([
      records[0].check_in_latitude,
      records[0].check_in_longitude,
    ]);
    expect(records[0].sekolah_id).toBe(schoolId);
    expect(records[0].pegawai_id).toBe(pegawaiId);
    expect(records[0].attendance_evaluation).toBe('ON_TIME');
    expect(records[0].evaluation_timezone_snapshot).toBe('Asia/Jakarta');
    expect(results[0].status.check_in?.at).toBe(nowCheckIn.toISOString());
    expect(results[1].status.check_in?.at).toBe(nowCheckIn.toISOString());
  });

  it('serializes parallel check-out without overwriting the first timestamp', async () => {
    await Promise.all([
      service.checkOut(
        identity,
        {
          latitude: 4.695135,
          longitude: 96.759255,
          accuracy: 12,
          captured_at: nowCheckOut.toISOString(),
        },
        nowCheckOut,
      ),
      service.checkOut(
        identity,
        {
          latitude: 4.6952,
          longitude: 96.7593,
          accuracy: 15,
          captured_at: nowCheckOut.toISOString(),
        },
        nowCheckOut,
      ),
    ]);
    const records = await prisma.presensi.findMany({
      where: {
        sekolah_id: schoolId,
        pegawai_id: pegawaiId,
        presensi_date: new Date('2026-11-21T00:00:00.000Z'),
      },
    });

    expect(records).toHaveLength(1);
    expect(records[0].check_out_time?.toISOString()).toBe(
      nowCheckOut.toISOString(),
    );
    expect([
      [4.695135, 96.759255],
      [4.6952, 96.7593],
    ]).toContainEqual([
      records[0].check_out_latitude,
      records[0].check_out_longitude,
    ]);
  });

  it('serializes parallel check-out-only requests and keeps check-in empty', async () => {
    const firstAt = new Date('2026-10-31T09:00:00.000Z');
    const secondAt = new Date('2026-10-31T09:00:01.000Z');
    const results = await Promise.all([
      service.checkOut(
        identity,
        {
          latitude: 4.695135,
          longitude: 96.759255,
          accuracy: 12,
          captured_at: firstAt.toISOString(),
        },
        firstAt,
      ),
      service.checkOut(
        identity,
        {
          latitude: 4.6952,
          longitude: 96.7593,
          accuracy: 15,
          captured_at: secondAt.toISOString(),
        },
        secondAt,
      ),
    ]);
    const records = await prisma.presensi.findMany({
      where: {
        sekolah_id: schoolId,
        pegawai_id: pegawaiId,
        presensi_date: new Date('2026-10-31T00:00:00.000Z'),
      },
    });

    expect(records).toHaveLength(1);
    expect(records[0].check_in_time).toBeNull();
    expect(records[0].check_in_latitude).toBeNull();
    expect(records[0].check_in_longitude).toBeNull();
    expect(records[0].check_out_time).not.toBeNull();
    expect([
      [firstAt.toISOString(), 4.695135, 96.759255],
      [secondAt.toISOString(), 4.6952, 96.7593],
    ]).toContainEqual([
      records[0].check_out_time?.toISOString(),
      records[0].check_out_latitude,
      records[0].check_out_longitude,
    ]);
    expect(records[0].attendance_evaluation).toBe('NOT_EVALUATED');
    expect(records[0].evaluation_reason).toBe('Absen masuk belum tercatat');
    expect(records[0].evaluation_timezone_snapshot).toBe('Asia/Jakarta');
    expect(
      results.filter((result) => result.action.already_recorded === false),
    ).toHaveLength(1);
    expect(
      results.filter((result) => result.action.already_recorded === true),
    ).toHaveLength(1);

    const retry = await service.checkOut(
      identity,
      {
        latitude: 4.6953,
        longitude: 96.7594,
        accuracy: 10,
        captured_at: new Date('2026-10-31T09:01:00.000Z').toISOString(),
      },
      new Date('2026-10-31T09:01:00.000Z'),
    );
    expect(retry.action.already_recorded).toBe(true);
    expect(
      await prisma.presensi.findUniqueOrThrow({
        where: {
          pegawai_id_presensi_date: {
            pegawai_id: pegawaiId,
            presensi_date: new Date('2026-10-31T00:00:00.000Z'),
          },
        },
      }),
    ).toEqual(records[0]);
  });

  it('preserves all stored timestamps and coordinates on later retries and reads the same history', async () => {
    const where = {
      pegawai_id_presensi_date: {
        pegawai_id: pegawaiId,
        presensi_date: new Date('2026-11-21T00:00:00Z'),
      },
    };
    const before = await prisma.presensi.findUniqueOrThrow({ where });
    const retryAt = new Date('2026-11-21T09:01:00Z');
    const location = {
      latitude: 4.6953,
      longitude: 96.7594,
      accuracy: 10,
      captured_at: retryAt.toISOString(),
    };
    expect(
      (await service.checkIn(identity, location, retryAt)).action
        .already_recorded,
    ).toBe(true);
    expect(
      (await service.checkOut(identity, location, retryAt)).action
        .already_recorded,
    ).toBe(true);
    expect(await prisma.presensi.findUniqueOrThrow({ where })).toEqual(before);
    const history = await service.getHistory(
      identity,
      { month: '2026-11', page: 1, limit: 10 },
      retryAt,
    );
    expect(history.total).toBe(1);
    expect(history.items[0]).toMatchObject({
      id: before.id,
      date: '2026-11-21',
      check_in: { at: before.check_in_time!.toISOString() },
      check_out: { at: before.check_out_time!.toISOString() },
    });
  });

  it('rejects out-of-area, stale, inaccurate and premature check-out without inserting records', async () => {
    const nextSaturday = new Date('2026-11-28T01:05:00Z');
    const location = {
      latitude: 4.695135,
      longitude: 96.759255,
      accuracy: 12,
      captured_at: nextSaturday.toISOString(),
    };
    const before = await prisma.presensi.count({
      where: { sekolah_id: schoolId },
    });
    for (const patch of [
      { latitude: 5 },
      { captured_at: '2026-11-28T01:00:00Z' },
      { accuracy: 101 },
    ]) {
      await expect(
        service.checkIn(identity, { ...location, ...patch }, nextSaturday),
      ).rejects.toMatchObject({ status: 400 });
    }
    await expect(
      service.checkOut(identity, location, nextSaturday),
    ).rejects.toMatchObject({ status: 400 });
    expect(
      await prisma.presensi.count({ where: { sekolah_id: schoolId } }),
    ).toBe(before);
  });
});
