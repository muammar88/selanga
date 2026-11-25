import { randomUUID } from 'crypto';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaClient, StatusPresensiSiswa } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { StudentAttendanceCategory } from './dto/attendance-query.dto';
import { MobileStudentAttendanceService } from './mobile-student-attendance.service';

const integrationUrl =
  process.env.MOBILE_ATTENDANCE_INTEGRATION_DATABASE_URL?.trim();
const describeIntegration = integrationUrl ? describe : describe.skip;

describeIntegration('Mobile student attendance PostgreSQL integration', () => {
  const prisma = new PrismaClient({
    datasourceUrl: integrationUrl,
  });
  const service = new MobileStudentAttendanceService(
    prisma as unknown as PrismaService,
  );
  const now = new Date('2026-11-21T01:05:00.000Z');
  let siteId: number;
  let schoolId: number;
  let scheduleId: number;
  let generalTypeId: number;
  let academicYearId: number;
  let studentIds: number[];
  let studentQrTokens: string[];
  let identity: {
    pegawai_id: number;
    sekolah_id: number;
    sekolah_uuid: string;
  };

  type StudentScanResult = Awaited<
    ReturnType<MobileStudentAttendanceService['scanStudent']>
  >;
  type GeneralScanResult = StudentScanResult & {
    class_name_at_scan: string | null;
    class_snapshot_available: boolean;
    class_at_scan: {
      available: boolean;
      name: string | null;
      display_name: string;
    };
  };
  const generalScanResult = (result: StudentScanResult): GeneralScanResult => {
    if (result.category !== StudentAttendanceCategory.UMUM) {
      throw new Error('Expected a general attendance scan result');
    }
    return result as GeneralScanResult;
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
        active: true,
      },
    });
    academicYearId = tahunAjaran.id;
    const generalType = await prisma.jenisAbsensiUmum.create({
      data: {
        sekolah_id: school.id,
        name: 'Apel Pagi',
        name_normalized: 'apel pagi',
        is_active: true,
      },
    });
    generalTypeId = generalType.id;
    const generalScheduleGroup = await prisma.jadwalAbsensiUmumGroup.create({
      data: { sekolah_id: school.id },
    });
    await prisma.jadwalAbsensiUmum.createMany({
      data: [6, 7].map((dayOfWeek) => ({
        sekolah_id: school.id,
        group_id: generalScheduleGroup.id,
        jenis_absensi_umum_id: generalType.id,
        day_of_week: dayOfWeek,
        name: 'Apel Pagi',
        name_normalized: 'apel pagi',
        start_time: '07:00',
        end_time: '07:30',
      })),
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
    studentQrTokens = [randomUUID(), randomUUID()];
    const students = await Promise.all([
      prisma.siswa.create({
        data: {
          sekolah_id: school.id,
          parent_id: parent.id,
          kelas_id: kelas.id,
          name: 'Siswa Satu',
          nis: `01-${suffix}`,
          qr_token: studentQrTokens[0],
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
          qr_token: studentQrTokens[1],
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
    await prisma.presensiSiswaUmum.deleteMany({
      where: { sekolah_id: schoolId },
    });
    await prisma.presensiSiswa.deleteMany({
      where: { sekolah_id: schoolId },
    });
  });

  afterAll(async () => {
    try {
      if (schoolId) {
        await prisma.presensiSiswaUmum.deleteMany({
          where: { sekolah_id: schoolId },
        });
        await prisma.presensiSiswa.deleteMany({
          where: { sekolah_id: schoolId },
        });
        await prisma.subjectSchedule.deleteMany({
          where: { sekolah_id: schoolId },
        });
        await prisma.jadwalAbsensiUmum.deleteMany({
          where: { sekolah_id: schoolId },
        });
        await prisma.jadwalAbsensiUmumGroup.deleteMany({
          where: { sekolah_id: schoolId },
        });
        await prisma.jenisAbsensiUmum.deleteMany({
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

  it('keeps concurrent general and subject scans idempotent', async () => {
    const generalRequest = {
      category: StudentAttendanceCategory.UMUM,
      academic_year_id: academicYearId,
      date: '2026-11-21',
      jenis_absensi_umum_id: generalTypeId,
      qr_payload: `selanga:student:v1:${studentQrTokens[0]}`,
    };
    const generalResults = await Promise.all([
      service.scanStudent(identity, generalRequest, now),
      service.scanStudent(identity, generalRequest, now),
    ]);
    const generalRecords = await prisma.presensiSiswaUmum.findMany({
      where: {
        sekolah_id: schoolId,
        jenis_absensi_umum_id: generalTypeId,
        presensi_date: new Date('2026-11-21T00:00:00.000Z'),
        siswa_id: studentIds[0],
      },
    });

    expect(generalRecords).toHaveLength(1);
    expect(generalResults.map((item) => item.outcome).sort()).toEqual([
      'sudah_tercatat',
      'tercatat',
    ]);

    const subjectRequest = {
      category: StudentAttendanceCategory.MATA_PELAJARAN,
      academic_year_id: academicYearId,
      date: '2026-11-21',
      subject_schedule_id: scheduleId,
      qr_payload: `selanga:student:v1:${studentQrTokens[1]}`,
    };
    const subjectResults = await Promise.all([
      service.scanStudent(identity, subjectRequest, now),
      service.scanStudent(identity, subjectRequest, now),
    ]);
    const subjectRecords = await prisma.presensiSiswa.findMany({
      where: {
        sekolah_id: schoolId,
        subject_schedule_id: scheduleId,
        presensi_date: new Date('2026-11-21T00:00:00.000Z'),
        siswa_id: studentIds[1],
      },
    });

    expect(subjectRecords).toHaveLength(1);
    expect(subjectResults.map((item) => item.outcome).sort()).toEqual([
      'sudah_tercatat',
      'tercatat',
    ]);
    expect(generalRecords[0].recorded_by_pegawai_id).toBe(identity.pegawai_id);
  });

  it('keeps the general class snapshot after a student moves and on retry', async () => {
    const stream = await prisma.stream.findFirstOrThrow({
      where: { sekolah_id: schoolId },
    });
    const original = await prisma.kelas.findFirstOrThrow({
      where: { sekolah_id: schoolId, name: 'XI IPA 1' },
    });
    const movedClass = await prisma.kelas.create({
      data: {
        sekolah_id: schoolId,
        stream_id: stream.id,
        name: 'XI IPA Pindahan',
        level: 11,
      },
    });
    const request = {
      category: StudentAttendanceCategory.UMUM,
      academic_year_id: academicYearId,
      date: '2026-11-21',
      jenis_absensi_umum_id: generalTypeId,
      qr_payload: `selanga:student:v1:${studentQrTokens[0]}`,
    };

    const first = generalScanResult(
      await service.scanStudent(identity, request, now),
    );
    await prisma.siswa.update({
      where: { id: studentIds[0] },
      data: { kelas_id: movedClass.id },
    });
    const retry = generalScanResult(
      await service.scanStudent(identity, request, now),
    );
    const record = await prisma.presensiSiswaUmum.findFirstOrThrow({
      where: {
        sekolah_id: schoolId,
        siswa_id: studentIds[0],
        jenis_absensi_umum_id: generalTypeId,
        presensi_date: new Date('2026-11-21T00:00:00.000Z'),
      },
    });

    expect(first.class_at_scan).toMatchObject({
      available: true,
      name: original.name,
    });
    expect(retry.outcome).toBe('sudah_tercatat');
    expect(retry.class_at_scan).toMatchObject({
      available: true,
      name: original.name,
    });
    expect(record.class_name_at_scan).toBe(original.name);
    expect(record.class_snapshot_available).toBe(true);

    const second = generalScanResult(
      await service.scanStudent(
        identity,
        {
          ...request,
          qr_payload: `selanga:student:v1:${studentQrTokens[1]}`,
        },
        now,
      ),
    );
    expect(second.class_at_scan).toMatchObject({
      available: true,
      name: original.name,
    });

    await prisma.siswa.update({
      where: { id: studentIds[0] },
      data: { kelas_id: original.id },
    });
    await prisma.siswa.update({
      where: { id: studentIds[1] },
      data: { kelas_id: movedClass.id },
    });
    const movedScan = generalScanResult(
      await service.scanStudent(
        identity,
        {
          ...request,
          category: StudentAttendanceCategory.UMUM,
          jenis_absensi_umum_id: generalTypeId,
          date: '2026-11-22',
          qr_payload: `selanga:student:v1:${studentQrTokens[1]}`,
        },
        new Date('2026-11-22T01:05:00.000Z'),
      ),
    );
    expect(movedScan.class_at_scan).toMatchObject({
      available: true,
      name: movedClass.name,
    });

    await prisma.siswa.update({
      where: { id: studentIds[1] },
      data: { kelas_id: original.id },
    });
  });

  it('keeps pre-migration general records explicitly unknown', async () => {
    await prisma.presensiSiswaUmum.create({
      data: {
        sekolah_id: schoolId,
        siswa_id: studentIds[0],
        tahun_ajaran_id: academicYearId,
        jenis_absensi_umum_id: generalTypeId,
        status: StatusPresensiSiswa.HADIR,
        presensi_date: new Date('2026-11-21T00:00:00.000Z'),
        scanned_at: now,
        recorded_by_pegawai_id: identity.pegawai_id,
      },
    });

    const history = await service.getGeneralHistory(
      identity,
      { month: '2026-11', page: 1, limit: 20 },
      now,
    );
    const record = await prisma.presensiSiswaUmum.findFirstOrThrow({
      where: { sekolah_id: schoolId, siswa_id: studentIds[0] },
    });

    expect(record.class_snapshot_available).toBe(false);
    expect(history.items[0].class_at_scan).toEqual({
      available: false,
      name: null,
      display_name: 'Kelas saat scan tidak tersedia',
    });
  });

  it('rejects a scan carrying the previous academic-year context', async () => {
    const newYear = await prisma.tahunAjaran.create({
      data: {
        sekolah_id: schoolId,
        name: 'Tahun Pengganti',
        start_date: new Date('2026-07-01T00:00:00.000Z'),
        end_date: new Date('2027-06-30T00:00:00.000Z'),
      },
    });
    try {
      await prisma.$transaction([
        prisma.tahunAjaran.update({
          where: { id: academicYearId },
          data: { active: false },
        }),
        prisma.tahunAjaran.update({
          where: { id: newYear.id },
          data: { active: true },
        }),
      ]);

      await expect(
        service.scanStudent(
          identity,
          {
            category: StudentAttendanceCategory.UMUM,
            academic_year_id: academicYearId,
            date: '2026-11-21',
            jenis_absensi_umum_id: generalTypeId,
            qr_payload: `selanga:student:v1:${studentQrTokens[0]}`,
          },
          now,
        ),
      ).rejects.toBeInstanceOf(ConflictException);
      await expect(
        prisma.presensiSiswaUmum.count({
          where: {
            sekolah_id: schoolId,
            siswa_id: studentIds[0],
            jenis_absensi_umum_id: generalTypeId,
            presensi_date: new Date('2026-11-21T00:00:00.000Z'),
          },
        }),
      ).resolves.toBe(0);
    } finally {
      await prisma.$transaction([
        prisma.tahunAjaran.update({
          where: { id: newYear.id },
          data: { active: false },
        }),
        prisma.tahunAjaran.update({
          where: { id: academicYearId },
          data: { active: true },
        }),
      ]);
      await prisma.tahunAjaran.delete({ where: { id: newYear.id } });
    }
  });

  it('does not overwrite a non-present status through QR scan', async () => {
    await prisma.presensiSiswaUmum.create({
      data: {
        sekolah_id: schoolId,
        siswa_id: studentIds[0],
        tahun_ajaran_id: (
          await prisma.tahunAjaran.findFirstOrThrow({
            where: { sekolah_id: schoolId, active: true },
          })
        ).id,
        jenis_absensi_umum_id: generalTypeId,
        status: StatusPresensiSiswa.IZIN,
        presensi_date: new Date('2026-11-21T00:00:00.000Z'),
        scanned_at: now,
        recorded_by_pegawai_id: identity.pegawai_id,
      },
    });

    await expect(
      service.scanStudent(
        identity,
        {
          category: StudentAttendanceCategory.UMUM,
          academic_year_id: academicYearId,
          date: '2026-11-21',
          jenis_absensi_umum_id: generalTypeId,
          qr_payload: `selanga:student:v1:${studentQrTokens[0]}`,
        },
        now,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    const record = await prisma.presensiSiswaUmum.findFirstOrThrow({
      where: {
        sekolah_id: schoolId,
        siswa_id: studentIds[0],
        jenis_absensi_umum_id: generalTypeId,
        presensi_date: new Date('2026-11-21T00:00:00.000Z'),
      },
    });
    expect(record.status).toBe(StatusPresensiSiswa.IZIN);
  });

  it('rejects a student from another class without inserting attendance', async () => {
    const stream = await prisma.stream.findFirstOrThrow({
      where: { sekolah_id: schoolId },
    });
    const otherClass = await prisma.kelas.create({
      data: {
        sekolah_id: schoolId,
        stream_id: stream.id,
        name: 'Kelas Lain',
        level: 11,
      },
    });
    const student = await prisma.siswa.findUniqueOrThrow({
      where: { id: studentIds[1] },
      select: { kelas_id: true },
    });
    try {
      await prisma.siswa.update({
        where: { id: studentIds[1] },
        data: { kelas_id: otherClass.id },
      });

      await expect(
        service.scanStudent(
          identity,
          {
            category: StudentAttendanceCategory.MATA_PELAJARAN,
            academic_year_id: academicYearId,
            date: '2026-11-21',
            subject_schedule_id: scheduleId,
            qr_payload: `selanga:student:v1:${studentQrTokens[1]}`,
          },
          now,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
      await expect(
        prisma.presensiSiswa.count({
          where: {
            sekolah_id: schoolId,
            subject_schedule_id: scheduleId,
            siswa_id: studentIds[1],
          },
        }),
      ).resolves.toBe(0);
    } finally {
      await prisma.siswa.update({
        where: { id: studentIds[1] },
        data: { kelas_id: student.kelas_id },
      });
      await prisma.kelas.delete({ where: { id: otherClass.id } });
    }
  });
});
