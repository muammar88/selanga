import { ConflictException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Prisma, PrismaClient, StatusPresensiSiswa } from '@prisma/client';
import { PrismaService } from '../src/prisma/prisma.service';
import { MobileStudentAttendanceService } from '../src/mobile/absensi/mobile-student-attendance.service';
import { JadwalMataPelajaranService } from '../src/sekolah/jadwal_mata_pelajaran/jadwal-mata-pelajaran.service';
import { TahunAjaranService } from '../src/sekolah/tahun_ajaran/tahun-ajaran.service';

const integrationUrl =
  process.env.SUBJECT_SCHEDULE_INTEGRATION_DATABASE_URL?.trim();
const describeIntegration = integrationUrl ? describe : describe.skip;

describeIntegration(
  'Subject schedule academic year PostgreSQL integration',
  () => {
    const prisma = new PrismaClient({ datasourceUrl: integrationUrl });
    const secondClient = new PrismaClient({ datasourceUrl: integrationUrl });
    const service = new JadwalMataPelajaranService(
      prisma as unknown as PrismaService,
    );
    const secondService = new JadwalMataPelajaranService(
      secondClient as unknown as PrismaService,
    );
    const yearService = new TahunAjaranService(
      prisma as unknown as PrismaService,
    );
    const adminAccess = { role: 'admin', pegawai_id: 1 };

    let siteId: number;
    let schoolId: number;
    let schoolUuid: string;
    let classId: number;
    let subjectId: number;
    let employeeId: number;
    let roomId: number;
    let parentId: number;
    let studentId: number;
    let currentYearId: number;
    let previousYearId: number;

    beforeAll(async () => {
      await Promise.all([prisma.$connect(), secondClient.$connect()]);
      const suffix = randomUUID().slice(0, 8);
      const site = await prisma.site.create({
        data: { name: `Issue 033 ${suffix}`, type: 'sekolah' },
      });
      siteId = site.id;
      const school = await prisma.sekolah.create({
        data: {
          site_id: site.id,
          uuid: randomUUID(),
          name: 'Sekolah Issue 033',
          username: `issue033-${suffix}`,
          password: 'test-only',
          timezone: 'Asia/Jakarta',
        },
      });
      schoolId = school.id;
      schoolUuid = school.uuid;
      const stream = await prisma.stream.create({
        data: { sekolah_id: schoolId, name: 'IPA' },
      });
      const kelas = await prisma.kelas.create({
        data: {
          sekolah_id: schoolId,
          stream_id: stream.id,
          name: 'X IPA 1',
          level: 10,
        },
      });
      classId = kelas.id;
      const subject = await prisma.subject.create({
        data: { sekolah_id: schoolId, name: 'Matematika' },
      });
      subjectId = subject.id;
      const jabatan = await prisma.jabatanSekolah.create({
        data: { sekolah_id: schoolId, name: 'Guru' },
      });
      const employee = await prisma.pegawai.create({
        data: {
          sekolah_id: schoolId,
          jabatan_id: jabatan.id,
          name: 'Guru Issue 033',
          username: `teacher-${suffix}`,
          password: 'test-only',
          gender: 'perempuan',
          status_pegawai: 'honorer',
          status_aktif: 'aktif',
        },
      });
      employeeId = employee.id;
      const room = await prisma.room.create({
        data: { sekolah_id: schoolId, name: 'Ruang 1' },
      });
      roomId = room.id;
      const parent = await prisma.parent.create({
        data: {
          sekolah_id: schoolId,
          name: 'Orang Tua',
          gender: 'perempuan',
        },
      });
      parentId = parent.id;
      const previousYear = await prisma.tahunAjaran.create({
        data: {
          sekolah_id: schoolId,
          name: '2025/2026',
          start_date: new Date('2025-07-01T00:00:00.000Z'),
          end_date: new Date('2026-06-30T00:00:00.000Z'),
        },
      });
      previousYearId = previousYear.id;
      const currentYear = await prisma.tahunAjaran.create({
        data: {
          sekolah_id: schoolId,
          name: '2026/2027',
          start_date: new Date('2026-07-01T00:00:00.000Z'),
          end_date: new Date('2027-06-30T00:00:00.000Z'),
        },
      });
      currentYearId = currentYear.id;
      const student = await prisma.siswa.create({
        data: {
          sekolah_id: schoolId,
          parent_id: parent.id,
          kelas_id: classId,
          name: 'Siswa Issue 033',
          nis: `033-${suffix}`,
          gender: 'perempuan',
          level: 10,
          status: 'aktif',
          tahun_ajaran_id: currentYearId,
        },
      });
      studentId = student.id;
    });

    afterAll(async () => {
      if (!schoolId) {
        await Promise.all([prisma.$disconnect(), secondClient.$disconnect()]);
        return;
      }
      await prisma.presensiSiswa.deleteMany({
        where: { sekolah_id: schoolId },
      });
      await prisma.subjectSchedule.deleteMany({
        where: { sekolah_id: schoolId },
      });
      await prisma.siswa.deleteMany({ where: { sekolah_id: schoolId } });
      await prisma.parent.deleteMany({ where: { sekolah_id: schoolId } });
      await prisma.tahunAjaran.deleteMany({ where: { sekolah_id: schoolId } });
      await prisma.subject.deleteMany({ where: { sekolah_id: schoolId } });
      await prisma.room.deleteMany({ where: { sekolah_id: schoolId } });
      const stream = await prisma.kelas.findUnique({
        where: { id: classId },
        select: { stream_id: true },
      });
      await prisma.kelas.deleteMany({ where: { sekolah_id: schoolId } });
      if (stream) {
        await prisma.stream.delete({ where: { id: stream.stream_id } });
      }
      await prisma.pegawai.deleteMany({ where: { sekolah_id: schoolId } });
      await prisma.jabatanSekolah.deleteMany({
        where: { sekolah_id: schoolId },
      });
      await prisma.sekolah.delete({ where: { id: schoolId } });
      await prisma.site.delete({ where: { id: siteId } });
      await Promise.all([prisma.$disconnect(), secondClient.$disconnect()]);
    });

    const scheduleData = (tahunAjaranId: number | null) => ({
      sekolah_id: schoolId,
      tahun_ajaran_id: tahunAjaranId,
      subject_id: subjectId,
      pegawai_id: employeeId,
      kelas_id: classId,
      room_id: roomId,
      day: 'senin' as const,
      start_time: '08:00',
      end_time: '09:30',
    });

    it('adds a nullable tenant-restricted year column, FK, and query indexes', async () => {
      const [column] = await prisma.$queryRaw<
        Array<{ is_nullable: string }>
      >(Prisma.sql`
      SELECT is_nullable
      FROM information_schema.columns
      WHERE table_name = 'SubjectSchedule'
        AND column_name = 'tahun_ajaran_id'
    `);
      const [foreignKey] = await prisma.$queryRaw<
        Array<{ delete_rule: string }>
      >(Prisma.sql`
      SELECT rc.delete_rule
      FROM information_schema.table_constraints tc
      JOIN information_schema.referential_constraints rc
        ON rc.constraint_name = tc.constraint_name
       AND rc.constraint_schema = tc.constraint_schema
      WHERE tc.table_name = 'SubjectSchedule'
        AND tc.constraint_name = 'SubjectSchedule_tahun_ajaran_id_fkey'
    `);
      const indexes = await prisma.$queryRaw<Array<{ indexname: string }>>(
        Prisma.sql`
        SELECT indexname
        FROM pg_indexes
        WHERE tablename = 'SubjectSchedule'
          AND indexname LIKE 'SubjectSchedule_sekolah_id_%tahun_ajaran_id%'
      `,
      );

      expect(column).toEqual({ is_nullable: 'YES' });
      expect(foreignKey).toEqual({ delete_rule: 'RESTRICT' });
      expect(indexes.length).toBeGreaterThanOrEqual(2);
    });

    it('keeps the same class separate across years and filters before pagination', async () => {
      await prisma.subjectSchedule.create({
        data: scheduleData(previousYearId),
      });
      await prisma.subjectSchedule.create({
        data: scheduleData(currentYearId),
      });
      await prisma.subjectSchedule.create({
        data: {
          ...scheduleData(currentYearId),
          day: 'selasa',
          start_time: '07:00',
          end_time: '08:30',
        },
      });
      const firstPage = await service.findAll(
        schoolId,
        {
          tahun_ajaran_id: currentYearId,
          kelas_id: classId,
          page: 1,
          limit: 1,
        },
        adminAccess,
      );
      const secondPage = await service.findAll(
        schoolId,
        {
          tahun_ajaran_id: currentYearId,
          kelas_id: classId,
          page: 2,
          limit: 1,
        },
        adminAccess,
      );
      const previous = await service.findAll(
        schoolId,
        {
          tahun_ajaran_id: previousYearId,
          kelas_id: classId,
          page: 1,
          limit: 10,
        },
        adminAccess,
      );
      const searched = await service.findAll(
        schoolId,
        {
          search: 'Matematika',
          tahun_ajaran_id: currentYearId,
          kelas_id: classId,
          page: 1,
          limit: 10,
        },
        adminAccess,
      );

      expect(firstPage.data.total).toBe(2);
      expect(firstPage.data.list[0]).toMatchObject({
        day: 'selasa',
        start_time: '07:00',
        tahun_ajaran_id: currentYearId,
      });
      expect(secondPage.data.list[0]).toMatchObject({
        day: 'senin',
        start_time: '08:00',
        tahun_ajaran_id: currentYearId,
      });
      expect(previous.data.total).toBe(1);
      expect(previous.data.list[0].tahun_ajaran_id).toBe(previousYearId);
      expect(searched.data.total).toBe(2);
    });

    it('rejects overlapping create and edit times in the same class and day', async () => {
      const baseline = await service.create(schoolId, {
        ...scheduleData(currentYearId),
        day: 'rabu',
        start_time: '13:00',
        end_time: '14:00',
      });

      await expect(
        service.create(schoolId, {
          ...scheduleData(currentYearId),
          day: 'rabu',
          start_time: '13:30',
          end_time: '14:30',
        }),
      ).rejects.toBeInstanceOf(ConflictException);

      const adjacent = await service.create(schoolId, {
        ...scheduleData(currentYearId),
        day: 'rabu',
        start_time: '14:00',
        end_time: '15:00',
      });
      expect(adjacent.data.start_time).toBe('14:00');

      await expect(
        service.update(adjacent.data.id, schoolId, {
          start_time: '13:30',
        }),
      ).rejects.toBeInstanceOf(ConflictException);

      const moved = await service.update(adjacent.data.id, schoolId, {
        start_time: '15:00',
        end_time: '16:00',
      });
      expect(moved.data.start_time).toBe('15:00');
      expect(moved.data.end_time).toBe('16:00');
      expect(moved.data.id).toBe(adjacent.data.id);
      expect(baseline.data.id).not.toBe(adjacent.data.id);
    });

    it('allows only one concurrent write to occupy the same class time slot', async () => {
      const data = {
        ...scheduleData(currentYearId),
        day: 'kamis' as const,
        start_time: '10:00',
        end_time: '11:00',
      };

      const results = await Promise.allSettled([
        service.create(schoolId, data),
        secondService.create(schoolId, data),
      ]);

      expect(
        results.filter((result) => result.status === 'fulfilled'),
      ).toHaveLength(1);
      const rejected = results.find((result) => result.status === 'rejected');
      expect(rejected?.status).toBe('rejected');
      if (rejected?.status === 'rejected') {
        expect(rejected.reason).toBeInstanceOf(ConflictException);
      }
      expect(
        await prisma.subjectSchedule.count({
          where: {
            sekolah_id: schoolId,
            tahun_ajaran_id: currentYearId,
            kelas_id: classId,
            day: 'kamis',
            start_time: '10:00',
            end_time: '11:00',
          },
        }),
      ).toBe(1);
    });

    it('assigns a legacy year in place, preserves attendance, and rejects outside dates', async () => {
      const legacy = await prisma.subjectSchedule.create({
        data: scheduleData(null),
      });
      const attendance = await prisma.presensiSiswa.create({
        data: {
          sekolah_id: schoolId,
          siswa_id: studentId,
          subject_schedule_id: legacy.id,
          presensi_date: new Date('2026-11-23T00:00:00.000Z'),
          status: 'HADIR',
        },
      });

      const assigned = await service.assignAcademicYear(legacy.id, schoolId, {
        tahun_ajaran_id: currentYearId,
      });
      const [preservedSchedule, preservedAttendance] = await Promise.all([
        prisma.subjectSchedule.findUniqueOrThrow({
          where: { id: legacy.id },
        }),
        prisma.presensiSiswa.findUniqueOrThrow({
          where: { id: attendance.id },
        }),
      ]);

      expect(assigned.data.id).toBe(legacy.id);
      expect(preservedSchedule.id).toBe(legacy.id);
      expect(preservedSchedule.tahun_ajaran_id).toBe(currentYearId);
      expect(preservedAttendance.subject_schedule_id).toBe(legacy.id);

      const outside = await prisma.subjectSchedule.create({
        data: scheduleData(null),
      });
      await prisma.presensiSiswa.create({
        data: {
          sekolah_id: schoolId,
          siswa_id: studentId,
          subject_schedule_id: outside.id,
          presensi_date: new Date('2025-06-30T00:00:00.000Z'),
          status: 'HADIR',
        },
      });

      await expect(
        service.assignAcademicYear(outside.id, schoolId, {
          tahun_ajaran_id: currentYearId,
        }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(
        (
          await prisma.subjectSchedule.findUniqueOrThrow({
            where: { id: outside.id },
          })
        ).tahun_ajaran_id,
      ).toBeNull();
    });

    it('allows only one concurrent legacy assignment to win', async () => {
      const legacy = await prisma.subjectSchedule.create({
        data: scheduleData(null),
      });

      const results = await Promise.allSettled([
        service.assignAcademicYear(legacy.id, schoolId, {
          tahun_ajaran_id: currentYearId,
        }),
        secondService.assignAcademicYear(legacy.id, schoolId, {
          tahun_ajaran_id: previousYearId,
        }),
      ]);

      expect(
        results.filter((result) => result.status === 'fulfilled'),
      ).toHaveLength(1);
      const rejected = results.find((result) => result.status === 'rejected');
      expect(rejected?.status).toBe('rejected');
      if (rejected?.status === 'rejected') {
        expect(rejected.reason).toBeInstanceOf(ConflictException);
      }
    });

    it('does not delete a year that is still referenced by schedules', async () => {
      await expect(
        yearService.remove({
          id: currentYearId,
        } as any),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('serializes concurrent attendance saves and year-range narrowing', async () => {
      const year = await prisma.tahunAjaran.create({
        data: {
          sekolah_id: schoolId,
          name: '2028/2029',
          start_date: new Date('2028-07-01T00:00:00.000Z'),
          end_date: new Date('2029-06-30T00:00:00.000Z'),
        },
      });
      const schedule = await prisma.subjectSchedule.create({
        data: {
          ...scheduleData(year.id),
          day: 'sabtu',
        },
      });
      const now = new Date('2028-07-01T01:00:00.000Z');
      const mobileService = new MobileStudentAttendanceService(
        prisma as unknown as PrismaService,
      );
      const identity = {
        pegawai_id: employeeId,
        sekolah_id: schoolId,
        sekolah_uuid: schoolUuid,
      };
      const yearRecord = await yearService.findOne(year.id, schoolId);

      const results = await Promise.allSettled([
        yearService.update(yearRecord, { start_date: '2028-07-02' }),
        mobileService.saveRoster(
          identity,
          {
            subject_schedule_id: schedule.id,
            date: '2028-07-01',
            entries: [
              {
                siswa_id: studentId,
                status: StatusPresensiSiswa.HADIR,
              },
            ],
          },
          now,
        ),
      ]);

      expect(
        results.filter((result) => result.status === 'fulfilled'),
      ).toHaveLength(1);
      const [savedAttendance, finalYear] = await Promise.all([
        prisma.presensiSiswa.findFirst({
          where: {
            sekolah_id: schoolId,
            subject_schedule_id: schedule.id,
            presensi_date: new Date('2028-07-01T00:00:00.000Z'),
          },
        }),
        prisma.tahunAjaran.findUniqueOrThrow({ where: { id: year.id } }),
      ]);
      if (savedAttendance) {
        expect(savedAttendance.presensi_date.getTime()).toBeGreaterThanOrEqual(
          finalYear.start_date.getTime(),
        );
        expect(savedAttendance.presensi_date.getTime()).toBeLessThanOrEqual(
          finalYear.end_date.getTime(),
        );
      } else {
        expect(finalYear.start_date).toEqual(
          new Date('2028-07-02T00:00:00.000Z'),
        );
      }
    });

    it('locks the target year before validating a legacy assignment', async () => {
      const year = await prisma.tahunAjaran.create({
        data: {
          sekolah_id: schoolId,
          name: '2030/2031',
          start_date: new Date('2030-07-01T00:00:00.000Z'),
          end_date: new Date('2031-06-30T00:00:00.000Z'),
        },
      });
      const schedule = await prisma.subjectSchedule.create({
        data: scheduleData(null),
      });
      await prisma.presensiSiswa.create({
        data: {
          sekolah_id: schoolId,
          siswa_id: studentId,
          subject_schedule_id: schedule.id,
          presensi_date: new Date('2030-07-01T00:00:00.000Z'),
          status: StatusPresensiSiswa.HADIR,
        },
      });
      const yearRecord = await yearService.findOne(year.id, schoolId);

      let signalYearRead!: () => void;
      const yearWasRead = new Promise<void>((resolve) => {
        signalYearRead = resolve;
      });
      let releaseAssignment!: () => void;
      const assignmentRelease = new Promise<void>((resolve) => {
        releaseAssignment = resolve;
      });
      let paused = false;
      const observedPrisma = new Proxy(prisma, {
        get(target, property, receiver) {
          if (property === '$transaction') {
            return (callback: (client: any) => unknown) =>
              target.$transaction(async (tx) => {
                const observedTx = new Proxy(tx, {
                  get(txTarget, txProperty) {
                    if (txProperty === 'tahunAjaran') {
                      return new Proxy(txTarget.tahunAjaran, {
                        get(yearClient, yearProperty) {
                          if (yearProperty === 'findFirstOrThrow') {
                            return async (...args: unknown[]) => {
                              const result = await (
                                yearClient.findFirstOrThrow as any
                              ).apply(yearClient, args);
                              if (!paused) {
                                paused = true;
                                signalYearRead();
                                await assignmentRelease;
                              }
                              return result;
                            };
                          }
                          const value = Reflect.get(yearClient, yearProperty);
                          return typeof value === 'function'
                            ? value.bind(yearClient)
                            : value;
                        },
                      });
                    }
                    const value = Reflect.get(txTarget, txProperty);
                    return typeof value === 'function'
                      ? value.bind(txTarget)
                      : value;
                  },
                });
                return callback(observedTx);
              });
          }
          const value = Reflect.get(target, property, receiver);
          return typeof value === 'function' ? value.bind(target) : value;
        },
      });
      const assignmentService = new JadwalMataPelajaranService(
        observedPrisma as unknown as PrismaService,
      );

      const assignment = assignmentService.assignAcademicYear(
        schedule.id,
        schoolId,
        { tahun_ajaran_id: year.id },
      );
      await yearWasRead;
      const narrowing = yearService.update(yearRecord, {
        start_date: '2030-07-02',
      });
      await new Promise((resolve) => setTimeout(resolve, 100));
      releaseAssignment();

      const [assignmentResult, narrowingResult] = await Promise.allSettled([
        assignment,
        narrowing,
      ]);

      expect(assignmentResult.status).toBe('fulfilled');
      expect(narrowingResult.status).toBe('rejected');
      if (narrowingResult.status === 'rejected') {
        expect(narrowingResult.reason).toBeInstanceOf(ConflictException);
      }
      const [finalYear, finalSchedule] = await Promise.all([
        prisma.tahunAjaran.findUniqueOrThrow({ where: { id: year.id } }),
        prisma.subjectSchedule.findUniqueOrThrow({
          where: { id: schedule.id },
        }),
      ]);
      expect(finalYear.start_date).toEqual(
        new Date('2030-07-01T00:00:00.000Z'),
      );
      expect(finalSchedule.tahun_ajaran_id).toBe(year.id);
    });
  },
);
