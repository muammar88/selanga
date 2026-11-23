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
      service.checkIn(identity, nowCheckIn),
      service.checkIn(identity, nowCheckIn),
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
    expect(results[0].status.check_in?.at).toBe(nowCheckIn.toISOString());
    expect(results[1].status.check_in?.at).toBe(nowCheckIn.toISOString());
  });

  it('serializes parallel check-out without overwriting the first timestamp', async () => {
    await Promise.all([
      service.checkOut(identity, nowCheckOut),
      service.checkOut(identity, nowCheckOut),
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
  });
});
