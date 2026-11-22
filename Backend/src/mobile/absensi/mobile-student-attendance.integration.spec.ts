import { randomUUID } from 'crypto';
import { ConflictException } from '@nestjs/common';
import { PrismaClient, StatusPresensiSiswa } from '@prisma/client';
import { MobileStudentAttendanceService } from './mobile-student-attendance.service';

const integrationUrl =
  process.env.MOBILE_ATTENDANCE_INTEGRATION_DATABASE_URL?.trim();
const describeIntegration = integrationUrl ? describe : describe.skip;

describeIntegration('Mobile student attendance PostgreSQL integration', () => {
  const prisma = new PrismaClient({
    datasourceUrl: integrationUrl,
  });
  const service = new MobileStudentAttendanceService(prisma);
  const now = new Date('2026-11-21T01:05:00.000Z');
  let siteId: number;
  let schoolId: number;
  let scheduleId: number;
  let studentIds: number[];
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
        name: `Mobile student integration ${suffix}`,
        type: 'sekolah',
      },
    });
    siteId = site.id;
    const school = await prisma.sekolah.create({
      data: {
        site_id: site.id,
        uuid: randomUUID(),
        name: 'Sekolah Integrasi',
        username: `mobile-student-${suffix}`,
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
        name: 'Guru Integrasi',
        username: `attendance-teacher-${suffix}`,
        password: 'not-used',
        gender: 'perempuan',
        status_pegawai: 'honorer',
        status_aktif: 'aktif',
      },
    });
    const stream = await prisma.stream.create({
      data: { sekolah_id: school.id, name: 'IPA' },
    });
    const kelas = await prisma.kelas.create({
      data: {
        sekolah_id: school.id,
        stream_id: stream.id,
        name: 'XI IPA 1',
        level: 11,
      },
    });
    const subject = await prisma.subject.create({
      data: { sekolah_id: school.id, name: 'Matematika' },
    });
    const room = await prisma.room.create({
      data: { sekolah_id: school.id, name: 'Ruang 4' },
    });
    const tahunAjaran = await prisma.tahunAjaran.create({
      data: {
        sekolah_id: school.id,
        name: '2026/2027',
        start_date: new Date('2026-07-01T00:00:00.000Z'),
        end_date: new Date('2027-06-30T00:00:00.000Z'),
      },
    });
    const schedule = await prisma.subjectSchedule.create({
      data: {
        sekolah_id: school.id,
        tahun_ajaran_id: tahunAjaran.id,
        subject_id: subject.id,
        pegawai_id: pegawai.id,
        kelas_id: kelas.id,
        room_id: room.id,
        day: 'sabtu',
        start_time: '08:00',
        end_time: '09:30',
      },
    });
    scheduleId = schedule.id;
    const parent = await prisma.parent.create({
      data: {
        sekolah_id: school.id,
        name: 'Orang Tua Integrasi',
        gender: 'perempuan',
      },
    });
    const students = await Promise.all([
      prisma.siswa.create({
        data: {
          sekolah_id: school.id,
          parent_id: parent.id,
          kelas_id: kelas.id,
          name: 'Siswa Satu',
          nis: `01-${suffix}`,
          gender: 'perempuan',
          level: 11,
          status: 'aktif',
          tahun_ajaran_id: tahunAjaran.id,
        },
      }),
      prisma.siswa.create({
        data: {
          sekolah_id: school.id,
          parent_id: parent.id,
          kelas_id: kelas.id,
          name: 'Siswa Dua',
          nis: `02-${suffix}`,
          gender: 'laki_laki',
          level: 11,
          status: 'aktif',
          tahun_ajaran_id: tahunAjaran.id,
        },
      }),
    ]);
    studentIds = students.map((student) => student.id);
    identity = {
      pegawai_id: pegawai.id,
      sekolah_id: school.id,
      sekolah_uuid: school.uuid,
    };
  });

  afterEach(async () => {
    await prisma.presensiSiswa.deleteMany({
      where: { sekolah_id: schoolId },
    });
  });

  afterAll(async () => {
    try {
      if (schoolId) {
        await prisma.presensiSiswa.deleteMany({
          where: { sekolah_id: schoolId },
        });
        await prisma.subjectSchedule.deleteMany({
          where: { sekolah_id: schoolId },
        });
        await prisma.siswa.deleteMany({ where: { sekolah_id: schoolId } });
        await prisma.parent.deleteMany({ where: { sekolah_id: schoolId } });
        await prisma.tahunAjaran.deleteMany({
          where: { sekolah_id: schoolId },
        });
        await prisma.subject.deleteMany({ where: { sekolah_id: schoolId } });
        await prisma.room.deleteMany({ where: { sekolah_id: schoolId } });
        await prisma.kelas.deleteMany({ where: { sekolah_id: schoolId } });
        await prisma.stream.deleteMany({ where: { sekolah_id: schoolId } });
        await prisma.pegawai.deleteMany({ where: { sekolah_id: schoolId } });
        await prisma.jabatanSekolah.deleteMany({
          where: { sekolah_id: schoolId },
        });
        await prisma.sekolah.delete({ where: { id: schoolId } });
      }
      if (siteId) {
        await prisma.site.delete({ where: { id: siteId } });
      }
    } finally {
      await prisma.$disconnect();
    }
  });

  it('serializes identical retries without duplicate student records', async () => {
    const dto = {
      subject_schedule_id: scheduleId,
      date: '2026-11-21',
      entries: studentIds.map((id) => ({
        siswa_id: id,
        status: StatusPresensiSiswa.HADIR,
      })),
    };

    const results = await Promise.all([
      service.saveRoster(identity, dto, now),
      service.saveRoster(identity, dto, now),
    ]);
    const records = await prisma.presensiSiswa.findMany({
      where: {
        sekolah_id: schoolId,
        subject_schedule_id: scheduleId,
        presensi_date: new Date('2026-11-21T00:00:00.000Z'),
      },
    });

    expect(records).toHaveLength(2);
    expect(results.reduce((sum, result) => sum + result.entry_count, 0)).toBe(
      4,
    );
  });

  it('serializes conflicting batches and keeps exactly one complete winner', async () => {
    const base = {
      subject_schedule_id: scheduleId,
      date: '2026-11-21',
      entries: studentIds.map((id) => ({
        siswa_id: id,
        status: StatusPresensiSiswa.HADIR,
      })),
    };
    const conflicting = {
      ...base,
      entries: studentIds.map((id) => ({
        siswa_id: id,
        status: StatusPresensiSiswa.IZIN,
      })),
    };

    const results = await Promise.allSettled([
      service.saveRoster(identity, base, now),
      service.saveRoster(identity, conflicting, now),
    ]);
    const records = await prisma.presensiSiswa.findMany({
      where: {
        sekolah_id: schoolId,
        subject_schedule_id: scheduleId,
        presensi_date: new Date('2026-11-21T00:00:00.000Z'),
      },
    });

    expect(
      results.filter((result) => result.status === 'fulfilled'),
    ).toHaveLength(1);
    const rejection = results.find((result) => result.status === 'rejected');
    expect(rejection?.status).toBe('rejected');
    if (rejection?.status === 'rejected') {
      expect(rejection.reason).toBeInstanceOf(ConflictException);
    }
    expect(records).toHaveLength(2);
    expect(new Set(records.map((record) => record.status))).toHaveProperty(
      'size',
      1,
    );
  });
});
