import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, StatusPresensiSiswa } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  formatDateOnly,
  formatSchoolTime,
  getSchoolWeekdayIndex,
  getSchoolWeekdayName,
  normalizeWorkDayName,
  parseSchoolDate,
  toSchoolDateOnly,
} from 'src/sekolah/common/time/school-timezone';
import { resolveCurrentAcademicYear } from 'src/sekolah/common/time/academic-year';
import {
  AttendanceHistoryQueryDto,
  SaveStudentAttendanceDto,
  ScanStudentAttendanceDto,
  StudentAttendanceCategory,
  StudentHistoryQueryDto,
  StudentRosterQueryDto,
} from './dto/attendance-query.dto';
import {
  getAttendanceDateContext,
  getAttendanceSchool,
  MobileAttendanceIdentity,
  resolveMonthRange,
} from './attendance-support';

const STUDENT_STATUS_LABELS: Record<StatusPresensiSiswa, string> = {
  [StatusPresensiSiswa.HADIR]: 'Hadir',
  [StatusPresensiSiswa.IZIN]: 'Izin',
  [StatusPresensiSiswa.SAKIT]: 'Sakit',
  [StatusPresensiSiswa.ALPHA]: 'Alpa',
};

const STUDENT_QR_PATTERN =
  /^selanga:student:v1:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

const toScheduleDayOfWeek = (weekdayIndex: number): number =>
  weekdayIndex === 0 ? 7 : weekdayIndex;

@Injectable()
export class MobileStudentAttendanceService {
  constructor(private readonly prisma: PrismaService) {}

  async getScanOptions(
    identity: MobileAttendanceIdentity,
    now: Date = new Date(),
  ) {
    try {
      const school = await getAttendanceSchool(this.prisma, identity);
      const dateContext = getAttendanceDateContext(school.timezone, now);
      const period = await resolveCurrentAcademicYear(
        this.prisma,
        identity.sekolah_id,
        now,
      );
      const activeYear = period.academic_year;
      const scheduleDayOfWeek = toScheduleDayOfWeek(dateContext.weekdayIndex);
      const [generalTypes, schedules] = await Promise.all([
        this.prisma.jenisAbsensiUmum.findMany({
          where: {
            sekolah_id: identity.sekolah_id,
            is_active: true,
            jadwalAbsensiUmum: {
              some: {
                sekolah_id: identity.sekolah_id,
                day_of_week: scheduleDayOfWeek,
                is_active: true,
              },
            },
          },
          orderBy: [{ name: 'asc' }, { id: 'asc' }],
          select: {
            id: true,
            name: true,
            description: true,
          },
        }),
        activeYear
          ? this.prisma.subjectSchedule.findMany({
              where: {
                sekolah_id: identity.sekolah_id,
                pegawai_id: identity.pegawai_id,
                tahun_ajaran_id: activeYear.id,
                day: dateContext.scheduleDay,
                kelas: { sekolah_id: identity.sekolah_id },
                subject: { sekolah_id: identity.sekolah_id },
                room: { sekolah_id: identity.sekolah_id },
              },
              orderBy: [
                { start_time: 'asc' },
                { kelas: { name: 'asc' } },
                { id: 'asc' },
              ],
              select: {
                id: true,
                day: true,
                start_time: true,
                end_time: true,
                subject: { select: { name: true } },
                kelas: { select: { id: true, name: true } },
                room: { select: { name: true } },
              },
            })
          : Promise.resolve([]),
      ]);
      const periodStatus = !activeYear
        ? 'tidak_ada_tahun_ajaran'
        : this.isDateWithinAcademicYear(dateContext.date, activeYear)
          ? 'tersedia'
          : 'di_luar_tahun_ajaran';

      return {
        server_time: now.toISOString(),
        timezone: school.timezone,
        date: dateContext.date,
        weekday: dateContext.weekdayName,
        academic_year: activeYear,
        period_status: periodStatus,
        categories: [
          {
            value: StudentAttendanceCategory.UMUM,
            label: 'Absensi Umum',
          },
          {
            value: StudentAttendanceCategory.MATA_PELAJARAN,
            label: 'Absensi Mata Pelajaran',
          },
        ],
        general_types: generalTypes.map((type) => ({
          id: type.id,
          name: type.name,
          description: type.description,
        })),
        subject_schedules: schedules.map((schedule) => ({
          id: schedule.id,
          day: schedule.day,
          start_time: schedule.start_time,
          end_time: schedule.end_time,
          subject_name: schedule.subject.name,
          kelas: schedule.kelas,
          room_name: schedule.room.name,
          label: `${schedule.subject.name ?? 'Mata pelajaran'} • ${
            schedule.kelas.name ?? 'Kelas'
          } • ${schedule.start_time}–${schedule.end_time}`,
        })),
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(
        'Gagal mengambil pilihan absensi siswa',
      );
    }
  }

  async scanStudent(
    identity: MobileAttendanceIdentity,
    dto: ScanStudentAttendanceDto,
    now: Date = new Date(),
  ) {
    try {
      const school = await getAttendanceSchool(this.prisma, identity);
      const dateContext = getAttendanceDateContext(school.timezone, now);
      const scheduleDayOfWeek = toScheduleDayOfWeek(dateContext.weekdayIndex);
      if (dto.date !== dateContext.date) {
        throw new ConflictException(
          'Tanggal sekolah sudah berubah. Muat ulang opsi absensi sebelum scan lagi.',
        );
      }
      const presensiDate = toSchoolDateOnly(dateContext.date);
      const token = this.parseStudentQr(dto.qr_payload);

      const result = await this.prisma.$transaction(
        async (tx) => {
          // Issue 038 updates academic years after locking the school. Sharing
          // this lock prevents a scan from mixing yesterday's academic year
          // with a newly activated year during the same transaction.
          await tx.$queryRaw<Array<{ id: number }>>(
            Prisma.sql`
              SELECT "id"
              FROM "Sekolah"
              WHERE "id" = ${identity.sekolah_id}
              FOR SHARE
            `,
          );
          const period = await resolveCurrentAcademicYear(
            tx as unknown as PrismaService,
            identity.sekolah_id,
            now,
          );
          const academicYear = period.academic_year;
          if (!academicYear) {
            throw new ConflictException(
              'Tahun ajaran aktif belum tersedia. Hubungi admin sekolah.',
            );
          }
          if (dto.academic_year_id !== academicYear.id) {
            throw new ConflictException(
              'Tahun ajaran aktif sudah berubah. Muat ulang opsi absensi sebelum scan lagi.',
            );
          }
          if (!this.isDateWithinAcademicYear(dateContext.date, academicYear)) {
            throw new ConflictException(
              'Tanggal sekolah berada di luar rentang tahun ajaran aktif. Hubungi admin sekolah.',
            );
          }

          if (dto.category === StudentAttendanceCategory.UMUM) {
            return this.scanGeneralAttendance(tx, {
              identity,
              token,
              generalTypeId: dto.jenis_absensi_umum_id!,
              academicYear,
              presensiDate,
              date: dateContext.date,
              dayOfWeek: scheduleDayOfWeek,
              now,
              timezone: school.timezone,
            });
          }
          return this.scanSubjectAttendance(tx, {
            identity,
            token,
            scheduleId: dto.subject_schedule_id!,
            academicYear,
            presensiDate,
            date: dateContext.date,
            timezone: school.timezone,
            now,
          });
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
          maxWait: 5_000,
          timeout: 15_000,
        },
      );

      return {
        message:
          result.outcome === 'tercatat'
            ? 'Kehadiran siswa berhasil dicatat.'
            : 'Kehadiran siswa sudah tercatat sebelumnya.',
        ...result,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (error instanceof RangeError) {
        throw new BadRequestException(error.message);
      }
      throw new InternalServerErrorException('Gagal mencatat kehadiran siswa');
    }
  }

  async getClasses(identity: MobileAttendanceIdentity, now: Date = new Date()) {
    try {
      const school = await getAttendanceSchool(this.prisma, identity);
      const dateContext = getAttendanceDateContext(school.timezone, now);
      const period = await resolveCurrentAcademicYear(
        this.prisma,
        identity.sekolah_id,
        now,
      );
      if (!period.academic_year) {
        return {
          server_time: now.toISOString(),
          timezone: school.timezone,
          date: dateContext.date,
          weekday: dateContext.weekdayName,
          academic_year: null,
          period_status: 'tidak_ada_tahun_ajaran',
          items: [],
          total: 0,
        };
      }
      const schedules = await this.prisma.subjectSchedule.findMany({
        where: {
          sekolah_id: identity.sekolah_id,
          pegawai_id: identity.pegawai_id,
          tahun_ajaran_id: period.academic_year.id,
          kelas: { sekolah_id: identity.sekolah_id },
          subject: { sekolah_id: identity.sekolah_id },
          room: { sekolah_id: identity.sekolah_id },
        },
        orderBy: [
          { kelas: { name: 'asc' } },
          { day: 'asc' },
          { start_time: 'asc' },
          { id: 'asc' },
        ],
        select: {
          id: true,
          kelas_id: true,
          day: true,
          start_time: true,
          end_time: true,
          subject: { select: { name: true } },
          kelas: {
            select: {
              id: true,
              name: true,
              level: true,
              _count: {
                select: {
                  siswa: { where: { status: 'aktif' } },
                },
              },
            },
          },
          room: { select: { name: true } },
        },
      });

      const classes = new Map<
        number,
        {
          id: number;
          name: string | null;
          level: number | null;
          schedules: Array<{
            id: number;
            day: string;
            start_time: string;
            end_time: string;
            subject_name: string | null;
            room_name: string | null;
            student_count: number;
            is_scheduled_today: boolean;
          }>;
        }
      >();
      for (const schedule of schedules) {
        const existing = classes.get(schedule.kelas_id) ?? {
          id: schedule.kelas.id,
          name: schedule.kelas.name,
          level: schedule.kelas.level,
          schedules: [],
        };
        existing.schedules.push({
          id: schedule.id,
          day: schedule.day,
          start_time: schedule.start_time,
          end_time: schedule.end_time,
          subject_name: schedule.subject.name,
          room_name: schedule.room.name,
          student_count: schedule.kelas._count.siswa,
          is_scheduled_today:
            normalizeWorkDayName(schedule.day) === dateContext.weekday,
        });
        classes.set(schedule.kelas_id, existing);
      }

      return {
        server_time: now.toISOString(),
        timezone: school.timezone,
        date: dateContext.date,
        weekday: dateContext.weekdayName,
        academic_year: period.academic_year,
        period_status: 'tersedia',
        items: Array.from(classes.values()),
        total: classes.size,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(
        'Gagal mengambil kelas dan jadwal mengajar',
      );
    }
  }

  async getHistoryClasses(
    identity: MobileAttendanceIdentity,
    now: Date = new Date(),
  ) {
    try {
      const school = await getAttendanceSchool(this.prisma, identity);
      const dateContext = getAttendanceDateContext(school.timezone, now);
      const [schedules, academicYears] = await Promise.all([
        this.prisma.subjectSchedule.findMany({
          where: {
            sekolah_id: identity.sekolah_id,
            pegawai_id: identity.pegawai_id,
            kelas: { sekolah_id: identity.sekolah_id },
            subject: { sekolah_id: identity.sekolah_id },
            room: { sekolah_id: identity.sekolah_id },
          },
          select: {
            kelas: {
              select: {
                id: true,
                name: true,
                level: true,
              },
            },
          },
        }),
        this.prisma.tahunAjaran.findMany({
          where: { sekolah_id: identity.sekolah_id },
          orderBy: [{ start_date: 'desc' }, { id: 'desc' }],
          select: {
            id: true,
            name: true,
            start_date: true,
            end_date: true,
            active: true,
          },
        }),
      ]);
      const classes = new Map<
        number,
        { id: number; name: string | null; level: number | null; schedules: [] }
      >();
      for (const schedule of schedules) {
        classes.set(schedule.kelas.id, {
          ...schedule.kelas,
          schedules: [],
        });
      }
      const items = Array.from(classes.values()).sort((left, right) =>
        (left.name ?? '').localeCompare(right.name ?? '', 'id'),
      );
      return {
        server_time: now.toISOString(),
        timezone: school.timezone,
        date: dateContext.date,
        weekday: dateContext.weekdayName,
        items,
        total: items.length,
        academic_years: academicYears.map((year) => ({
          id: year.id,
          name: year.name,
          start_date: formatDateOnly(year.start_date),
          end_date: formatDateOnly(year.end_date),
          active: year.active,
        })),
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(
        'Gagal mengambil kelas yang memiliki riwayat absensi',
      );
    }
  }

  async getHistoryOptions(
    identity: MobileAttendanceIdentity,
    now: Date = new Date(),
  ) {
    try {
      const school = await getAttendanceSchool(this.prisma, identity);
      const dateContext = getAttendanceDateContext(school.timezone, now);
      const academicYears = await this.prisma.tahunAjaran.findMany({
        where: { sekolah_id: identity.sekolah_id },
        orderBy: [{ start_date: 'desc' }, { id: 'desc' }],
        select: {
          id: true,
          name: true,
          start_date: true,
          end_date: true,
          active: true,
        },
      });

      return {
        server_time: now.toISOString(),
        timezone: school.timezone,
        date: dateContext.date,
        weekday: dateContext.weekdayName,
        academic_years: academicYears.map((year) => ({
          id: year.id,
          name: year.name,
          start_date: formatDateOnly(year.start_date),
          end_date: formatDateOnly(year.end_date),
          active: year.active,
        })),
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(
        'Gagal mengambil opsi riwayat absensi siswa',
      );
    }
  }

  async getRoster(
    identity: MobileAttendanceIdentity,
    query: StudentRosterQueryDto,
    now: Date = new Date(),
  ) {
    try {
      const school = await getAttendanceSchool(this.prisma, identity);
      parseSchoolDate(query.date);
      const schedule = await this.findOwnedSchedule(
        identity,
        query.subject_schedule_id,
      );
      this.assertSchedulePeriod(schedule, query.date);
      this.assertScheduleDay(schedule.day, query.date, school.timezone);
      const presensiDate = toSchoolDateOnly(query.date);
      const page = query.page ?? 1;
      const limit = query.limit ?? 20;
      const studentWhere: Prisma.SiswaWhereInput = {
        sekolah_id: identity.sekolah_id,
        kelas_id: schedule.kelas_id,
        status: 'aktif',
      };

      const [students, total, savedTotal] = await Promise.all([
        this.prisma.siswa.findMany({
          where: studentWhere,
          orderBy: [{ name: 'asc' }, { id: 'asc' }],
          skip: (page - 1) * limit,
          take: limit,
          select: {
            id: true,
            name: true,
            nis: true,
            presensiSiswa: {
              where: {
                sekolah_id: identity.sekolah_id,
                subject_schedule_id: schedule.id,
                presensi_date: presensiDate,
              },
              take: 1,
              select: {
                id: true,
                status: true,
                note: true,
                updated_at: true,
              },
            },
          },
        }),
        this.prisma.siswa.count({ where: studentWhere }),
        this.prisma.presensiSiswa.count({
          where: {
            sekolah_id: identity.sekolah_id,
            subject_schedule_id: schedule.id,
            presensi_date: presensiDate,
          },
        }),
      ]);

      return {
        server_time: now.toISOString(),
        timezone: school.timezone,
        date: query.date,
        subject_schedule: this.scheduleIdentity(schedule),
        items: students.map((student) => {
          const saved = student.presensiSiswa[0] ?? null;
          return {
            siswa_id: student.id,
            name: student.name,
            nis: student.nis,
            saved: saved
              ? {
                  presensi_siswa_id: saved.id,
                  status: saved.status,
                  status_label: STUDENT_STATUS_LABELS[saved.status],
                  note: saved.note,
                  updated_at: saved.updated_at.toISOString(),
                }
              : null,
          };
        }),
        total,
        saved_total: savedTotal,
        page,
        limit,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (error instanceof RangeError) {
        throw new BadRequestException(error.message);
      }
      throw new InternalServerErrorException(
        'Gagal mengambil daftar absensi siswa',
      );
    }
  }

  async saveRoster(
    identity: MobileAttendanceIdentity,
    dto: SaveStudentAttendanceDto,
    now: Date = new Date(),
  ) {
    try {
      const school = await getAttendanceSchool(this.prisma, identity);
      const dateContext = getAttendanceDateContext(school.timezone, now);
      if (dto.date !== dateContext.date) {
        throw new BadRequestException(
          'Absensi siswa hanya dapat disimpan untuk tanggal sekolah hari ini',
        );
      }
      parseSchoolDate(dto.date);
      this.assertUniqueStudents(dto);
      const normalizedEntries = dto.entries.map((entry) => ({
        siswa_id: entry.siswa_id,
        status: entry.status,
        note: entry.note?.trim() || null,
      }));
      const studentIds = normalizedEntries.map((entry) => entry.siswa_id);
      const presensiDate = toSchoolDateOnly(dto.date);

      const result = await this.prisma.$transaction(
        async (tx) => {
          // Locking the owned schedule serializes batches for this lesson and
          // makes the idempotent read/compare/write sequence safe.
          const locked = await tx.$queryRaw<Array<{ id: number }>>(
            Prisma.sql`
              SELECT "id"
              FROM "SubjectSchedule"
              WHERE "id" = ${dto.subject_schedule_id}
                AND "sekolah_id" = ${identity.sekolah_id}
                AND "pegawai_id" = ${identity.pegawai_id}
              FOR UPDATE
            `,
          );
          if (locked.length !== 1) {
            throw new NotFoundException('Jadwal tidak tersedia untuk akun ini');
          }

          const schedule = await tx.subjectSchedule.findFirst({
            where: {
              id: dto.subject_schedule_id,
              sekolah_id: identity.sekolah_id,
              pegawai_id: identity.pegawai_id,
            },
            select: {
              id: true,
              kelas_id: true,
              tahun_ajaran_id: true,
              day: true,
              start_time: true,
              end_time: true,
              subject: { select: { name: true } },
              kelas: { select: { id: true, name: true } },
              room: { select: { name: true } },
              tahunAjaran: {
                select: {
                  id: true,
                  name: true,
                  start_date: true,
                  end_date: true,
                },
              },
            },
          });
          if (!schedule) {
            throw new NotFoundException('Jadwal tidak tersedia untuk akun ini');
          }
          this.assertSchedulePeriod(schedule, dto.date);
          this.assertScheduleDay(schedule.day, dto.date, school.timezone);

          const validStudents = await tx.siswa.findMany({
            where: {
              id: { in: studentIds },
              sekolah_id: identity.sekolah_id,
              kelas_id: schedule.kelas_id,
              status: 'aktif',
            },
            select: { id: true },
          });
          if (validStudents.length !== new Set(studentIds).size) {
            throw new BadRequestException(
              'Seluruh siswa harus aktif dan berasal dari kelas jadwal ini',
            );
          }

          const existing = await tx.presensiSiswa.findMany({
            where: {
              sekolah_id: identity.sekolah_id,
              subject_schedule_id: schedule.id,
              presensi_date: presensiDate,
              siswa_id: { in: studentIds },
            },
            select: {
              siswa_id: true,
              status: true,
              note: true,
            },
          });
          const existingByStudent = new Map(
            existing.map((record) => [record.siswa_id, record]),
          );
          for (const entry of normalizedEntries) {
            const current = existingByStudent.get(entry.siswa_id);
            if (
              current &&
              (current.status !== entry.status ||
                (current.note ?? null) !== entry.note)
            ) {
              throw new ConflictException(
                'Sebagian absensi sudah diubah. Muat ulang data sebelum menyimpan.',
              );
            }
          }

          const missing = normalizedEntries.filter(
            (entry) => !existingByStudent.has(entry.siswa_id),
          );
          if (missing.length > 0) {
            await tx.presensiSiswa.createMany({
              data: missing.map((entry) => ({
                sekolah_id: identity.sekolah_id,
                subject_schedule_id: schedule.id,
                presensi_date: presensiDate,
                siswa_id: entry.siswa_id,
                status: entry.status,
                note: entry.note,
                scanned_at: now,
                recorded_by_pegawai_id: identity.pegawai_id,
              })),
              skipDuplicates: true,
            });
          }

          return {
            created: missing.length,
            unchanged: normalizedEntries.length - missing.length,
            entry_count: normalizedEntries.length,
            date: dto.date,
            subject_schedule: this.scheduleIdentity(schedule),
          };
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
          maxWait: 5_000,
          timeout: 15_000,
        },
      );

      return {
        message: 'Absensi siswa berhasil disimpan',
        ...result,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (error instanceof RangeError) {
        throw new BadRequestException(error.message);
      }
      throw new InternalServerErrorException('Gagal menyimpan absensi siswa');
    }
  }

  async getHistory(
    identity: MobileAttendanceIdentity,
    query: StudentHistoryQueryDto,
    now: Date = new Date(),
  ) {
    try {
      const school = await getAttendanceSchool(this.prisma, identity);
      await this.assertHistoryAcademicYear(
        identity.sekolah_id,
        query.tahun_ajaran_id,
      );
      const classSchedule = await this.prisma.subjectSchedule.findFirst({
        where: {
          sekolah_id: identity.sekolah_id,
          pegawai_id: identity.pegawai_id,
          kelas_id: query.kelas_id,
        },
        select: {
          kelas: { select: { id: true, name: true, level: true } },
        },
      });
      if (!classSchedule) {
        throw new NotFoundException('Kelas tidak tersedia untuk akun ini');
      }
      const range = resolveMonthRange(query.month, school.timezone, now);
      const where: Prisma.PresensiSiswaWhereInput = {
        sekolah_id: identity.sekolah_id,
        presensi_date: { gte: range.start, lte: range.end },
        subjectSchedule: {
          sekolah_id: identity.sekolah_id,
          pegawai_id: identity.pegawai_id,
          kelas_id: query.kelas_id,
          ...(query.tahun_ajaran_id
            ? { tahun_ajaran_id: query.tahun_ajaran_id }
            : {}),
        },
      };
      const page = query.page ?? 1;
      const limit = query.limit ?? 20;
      const [items, total, statusGroups] = await Promise.all([
        this.prisma.presensiSiswa.findMany({
          where,
          orderBy: [
            { presensi_date: 'desc' },
            { subject_schedule_id: 'asc' },
            { id: 'desc' },
          ],
          skip: (page - 1) * limit,
          take: limit,
          select: {
            id: true,
            presensi_date: true,
            status: true,
            note: true,
            scanned_at: true,
            siswa: { select: { id: true, name: true, nis: true } },
            recordedByPegawai: { select: { id: true, name: true } },
            subjectSchedule: {
              select: {
                id: true,
                day: true,
                start_time: true,
                end_time: true,
                subject: { select: { name: true } },
                kelas: { select: { id: true, name: true } },
                room: { select: { name: true } },
                tahunAjaran: {
                  select: {
                    id: true,
                    name: true,
                    start_date: true,
                    end_date: true,
                  },
                },
              },
            },
          },
        }),
        this.prisma.presensiSiswa.count({ where }),
        this.prisma.presensiSiswa.groupBy({
          by: ['status'],
          where,
          _count: { _all: true },
        }),
      ]);
      const counts = new Map<StatusPresensiSiswa, number>();
      for (const group of statusGroups) {
        counts.set(group.status, group._count._all);
      }
      const summary = {
        total_records: total,
        hadir: counts.get(StatusPresensiSiswa.HADIR) ?? 0,
        izin: counts.get(StatusPresensiSiswa.IZIN) ?? 0,
        sakit: counts.get(StatusPresensiSiswa.SAKIT) ?? 0,
        alpha: counts.get(StatusPresensiSiswa.ALPHA) ?? 0,
        present_percentage:
          total === 0
            ? null
            : Number(
                (
                  ((counts.get(StatusPresensiSiswa.HADIR) ?? 0) / total) *
                  100
                ).toFixed(2),
              ),
        percentage_denominator: 'student_schedule_record',
      };

      return {
        server_time: now.toISOString(),
        timezone: school.timezone,
        month: range.month,
        kelas: classSchedule.kelas,
        tahun_ajaran_id: query.tahun_ajaran_id ?? null,
        items: items.map((record) => ({
          id: record.id,
          category: StudentAttendanceCategory.MATA_PELAJARAN,
          date: formatDateOnly(record.presensi_date),
          siswa: record.siswa,
          subject_schedule: this.scheduleIdentity(record.subjectSchedule),
          status: record.status,
          status_label: STUDENT_STATUS_LABELS[record.status],
          note: record.note,
          recorded_at: record.scanned_at?.toISOString() ?? null,
          recorded_time: record.scanned_at
            ? formatSchoolTime(record.scanned_at, school.timezone)
            : null,
          recorded_time_available: record.scanned_at !== null,
          recorded_by: record.recordedByPegawai,
        })),
        total,
        page,
        limit,
        summary,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (error instanceof RangeError) {
        throw new BadRequestException(error.message);
      }
      throw new InternalServerErrorException(
        'Gagal mengambil riwayat absensi siswa',
      );
    }
  }

  async getGeneralHistory(
    identity: MobileAttendanceIdentity,
    query: AttendanceHistoryQueryDto,
    now: Date = new Date(),
  ) {
    try {
      const school = await getAttendanceSchool(this.prisma, identity);
      await this.assertHistoryAcademicYear(
        identity.sekolah_id,
        query.tahun_ajaran_id,
      );
      const range = resolveMonthRange(query.month, school.timezone, now);
      const page = query.page ?? 1;
      const limit = query.limit ?? 20;
      const where: Prisma.PresensiSiswaUmumWhereInput = {
        sekolah_id: identity.sekolah_id,
        presensi_date: { gte: range.start, lte: range.end },
        ...(query.tahun_ajaran_id
          ? { tahun_ajaran_id: query.tahun_ajaran_id }
          : {}),
      };
      const [items, total, statusGroups] = await Promise.all([
        this.prisma.presensiSiswaUmum.findMany({
          where,
          orderBy: [
            { presensi_date: 'desc' },
            { scanned_at: 'desc' },
            { id: 'desc' },
          ],
          skip: (page - 1) * limit,
          take: limit,
          select: {
            id: true,
            presensi_date: true,
            status: true,
            scanned_at: true,
            class_name_at_scan: true,
            class_snapshot_available: true,
            siswa: {
              select: {
                id: true,
                name: true,
                nis: true,
                kelas: { select: { id: true, name: true } },
              },
            },
            jenisAbsensiUmum: { select: { id: true, name: true } },
            tahunAjaran: {
              select: {
                id: true,
                name: true,
                start_date: true,
                end_date: true,
              },
            },
            recordedByPegawai: { select: { id: true, name: true } },
          },
        }),
        this.prisma.presensiSiswaUmum.count({ where }),
        this.prisma.presensiSiswaUmum.groupBy({
          by: ['status'],
          where,
          _count: { _all: true },
        }),
      ]);
      const counts = new Map<StatusPresensiSiswa, number>();
      for (const group of statusGroups) {
        counts.set(group.status, group._count._all);
      }

      return {
        server_time: now.toISOString(),
        timezone: school.timezone,
        month: range.month,
        category: StudentAttendanceCategory.UMUM,
        tahun_ajaran_id: query.tahun_ajaran_id ?? null,
        items: items.map((record) => ({
          id: record.id,
          category: StudentAttendanceCategory.UMUM,
          date: formatDateOnly(record.presensi_date),
          siswa: {
            id: record.siswa.id,
            name: record.siswa.name,
            nis: record.siswa.nis,
            kelas: record.siswa.kelas,
          },
          jenis_absensi_umum: record.jenisAbsensiUmum,
          tahun_ajaran: {
            id: record.tahunAjaran.id,
            name: record.tahunAjaran.name,
            start_date: formatDateOnly(record.tahunAjaran.start_date),
            end_date: formatDateOnly(record.tahunAjaran.end_date),
          },
          status: record.status,
          status_label: STUDENT_STATUS_LABELS[record.status],
          recorded_at: record.scanned_at.toISOString(),
          recorded_time: formatSchoolTime(record.scanned_at, school.timezone),
          recorded_time_available: true,
          recorded_by: record.recordedByPegawai,
          current_kelas: record.siswa.kelas,
          class_name_at_scan: record.class_name_at_scan,
          class_snapshot_available: record.class_snapshot_available,
          class_at_scan: this.generalHistoryClass(record),
          label: `${record.jenisAbsensiUmum.name} • ${
            this.generalHistoryClass(record).display_name
          }`,
        })),
        total,
        page,
        limit,
        summary: {
          total_records: total,
          hadir: counts.get(StatusPresensiSiswa.HADIR) ?? 0,
          izin: counts.get(StatusPresensiSiswa.IZIN) ?? 0,
          sakit: counts.get(StatusPresensiSiswa.SAKIT) ?? 0,
          alpha: counts.get(StatusPresensiSiswa.ALPHA) ?? 0,
          present_percentage:
            total === 0
              ? null
              : Number(
                  (
                    ((counts.get(StatusPresensiSiswa.HADIR) ?? 0) / total) *
                    100
                  ).toFixed(2),
                ),
          percentage_denominator: 'student_general_record',
        },
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (error instanceof RangeError) {
        throw new BadRequestException(error.message);
      }
      throw new InternalServerErrorException(
        'Gagal mengambil riwayat absensi umum siswa',
      );
    }
  }

  private async scanGeneralAttendance(
    tx: Prisma.TransactionClient,
    input: {
      identity: MobileAttendanceIdentity;
      token: string;
      generalTypeId: number;
      academicYear: {
        id: number;
        name: string | null;
        start_date: string;
        end_date: string;
      };
      presensiDate: Date;
      date: string;
      dayOfWeek: number;
      now: Date;
      timezone: string;
    },
  ) {
    const lockedGeneralType = await tx.$queryRaw<Array<{ id: number }>>(
      Prisma.sql`
        SELECT "id"
        FROM "JenisAbsensiUmum"
        WHERE "id" = ${input.generalTypeId}
          AND "sekolah_id" = ${input.identity.sekolah_id}
          AND "is_active" = true
        FOR SHARE
      `,
    );
    if (lockedGeneralType.length !== 1) {
      throw new NotFoundException(
        'Jenis absensi umum tidak tersedia atau sudah tidak aktif',
      );
    }
    const generalType = await tx.jenisAbsensiUmum.findFirst({
      where: {
        id: input.generalTypeId,
        sekolah_id: input.identity.sekolah_id,
        is_active: true,
      },
      select: { id: true, name: true },
    });
    if (!generalType) {
      throw new NotFoundException(
        'Jenis absensi umum tidak tersedia atau sudah tidak aktif',
      );
    }
    const schedule = await tx.jadwalAbsensiUmum.findFirst({
      where: {
        sekolah_id: input.identity.sekolah_id,
        jenis_absensi_umum_id: generalType.id,
        day_of_week: input.dayOfWeek,
        is_active: true,
      },
      select: { id: true },
    });
    if (!schedule) {
      throw new ConflictException(
        'Jadwal absensi umum tidak tersedia hari ini atau sudah berubah. Muat ulang pilihan absensi.',
      );
    }
    const student = await tx.siswa.findFirst({
      where: {
        sekolah_id: input.identity.sekolah_id,
        qr_token: input.token,
        status: 'aktif',
        tahun_ajaran_id: input.academicYear.id,
      },
      select: {
        id: true,
        name: true,
        nis: true,
        kelas: { select: { id: true, name: true } },
      },
    });
    if (!student) {
      throw new NotFoundException(
        'QR siswa tidak valid, siswa tidak aktif, atau tidak terdaftar pada tahun ajaran aktif',
      );
    }

    const created = await tx.presensiSiswaUmum.createMany({
      data: [
        {
          sekolah_id: input.identity.sekolah_id,
          siswa_id: student.id,
          tahun_ajaran_id: input.academicYear.id,
          jenis_absensi_umum_id: generalType.id,
          presensi_date: input.presensiDate,
          status: StatusPresensiSiswa.HADIR,
          scanned_at: input.now,
          recorded_by_pegawai_id: input.identity.pegawai_id,
          class_name_at_scan: student.kelas?.name ?? null,
          class_snapshot_available: true,
        },
      ],
      skipDuplicates: true,
    });
    const saved = await tx.presensiSiswaUmum.findFirst({
      where: {
        sekolah_id: input.identity.sekolah_id,
        siswa_id: student.id,
        tahun_ajaran_id: input.academicYear.id,
        jenis_absensi_umum_id: generalType.id,
        presensi_date: input.presensiDate,
      },
      select: {
        id: true,
        status: true,
        scanned_at: true,
        class_name_at_scan: true,
        class_snapshot_available: true,
      },
    });
    if (!saved) {
      throw new InternalServerErrorException(
        'Kehadiran siswa tidak dapat dikonfirmasi',
      );
    }
    if (saved.status !== StatusPresensiSiswa.HADIR) {
      throw new ConflictException(
        `Siswa sudah memiliki status ${STUDENT_STATUS_LABELS[saved.status]}. Koreksi melalui alur absensi yang berwenang.`,
      );
    }
    const classAtScan = this.generalHistoryClass(saved);

    return {
      outcome: created.count === 1 ? 'tercatat' : 'sudah_tercatat',
      category: StudentAttendanceCategory.UMUM,
      date: input.date,
      siswa: {
        id: student.id,
        name: student.name,
        nis: student.nis,
        kelas: student.kelas,
      },
      attendance_context: {
        category: StudentAttendanceCategory.UMUM,
        jenis_absensi_umum: generalType,
        class_at_scan: classAtScan,
        label: generalType.name,
      },
      presensi_siswa_umum_id: saved.id,
      status: saved.status,
      status_label: STUDENT_STATUS_LABELS[saved.status],
      recorded_at: saved.scanned_at.toISOString(),
      recorded_time: formatSchoolTime(saved.scanned_at, input.timezone),
      recorded_time_available: true,
      class_name_at_scan: saved.class_name_at_scan,
      class_snapshot_available: saved.class_snapshot_available,
      class_at_scan: classAtScan,
    };
  }

  private async scanSubjectAttendance(
    tx: Prisma.TransactionClient,
    input: {
      identity: MobileAttendanceIdentity;
      token: string;
      scheduleId: number;
      academicYear: {
        id: number;
        name: string | null;
        start_date: string;
        end_date: string;
      };
      presensiDate: Date;
      date: string;
      timezone: string;
      now: Date;
    },
  ) {
    const lockedSchedule = await tx.$queryRaw<Array<{ id: number }>>(
      Prisma.sql`
        SELECT "id"
        FROM "SubjectSchedule"
        WHERE "id" = ${input.scheduleId}
          AND "sekolah_id" = ${input.identity.sekolah_id}
          AND "pegawai_id" = ${input.identity.pegawai_id}
          AND "tahun_ajaran_id" = ${input.academicYear.id}
        FOR SHARE
      `,
    );
    if (lockedSchedule.length !== 1) {
      throw new NotFoundException(
        'Jadwal tidak tersedia untuk akun ini pada tahun ajaran aktif',
      );
    }
    const schedule = await tx.subjectSchedule.findFirst({
      where: {
        id: input.scheduleId,
        sekolah_id: input.identity.sekolah_id,
        pegawai_id: input.identity.pegawai_id,
        tahun_ajaran_id: input.academicYear.id,
        kelas: { sekolah_id: input.identity.sekolah_id },
        subject: { sekolah_id: input.identity.sekolah_id },
        room: { sekolah_id: input.identity.sekolah_id },
      },
      select: {
        id: true,
        kelas_id: true,
        tahun_ajaran_id: true,
        day: true,
        start_time: true,
        end_time: true,
        subject: { select: { name: true } },
        kelas: { select: { id: true, name: true } },
        room: { select: { name: true } },
        tahunAjaran: {
          select: { id: true, name: true, start_date: true, end_date: true },
        },
      },
    });
    if (!schedule) {
      throw new NotFoundException(
        'Jadwal tidak tersedia untuk akun ini pada tahun ajaran aktif',
      );
    }
    this.assertScheduleDay(schedule.day, input.date, input.timezone);
    const student = await tx.siswa.findFirst({
      where: {
        sekolah_id: input.identity.sekolah_id,
        qr_token: input.token,
        status: 'aktif',
        tahun_ajaran_id: input.academicYear.id,
        kelas_id: schedule.kelas_id,
      },
      select: {
        id: true,
        name: true,
        nis: true,
        kelas: { select: { id: true, name: true } },
      },
    });
    if (!student) {
      throw new BadRequestException(
        'QR siswa tidak valid, siswa tidak aktif, atau tidak berada pada kelas jadwal ini',
      );
    }

    const created = await tx.presensiSiswa.createMany({
      data: [
        {
          sekolah_id: input.identity.sekolah_id,
          siswa_id: student.id,
          subject_schedule_id: schedule.id,
          presensi_date: input.presensiDate,
          status: StatusPresensiSiswa.HADIR,
          scanned_at: input.now,
          recorded_by_pegawai_id: input.identity.pegawai_id,
        },
      ],
      skipDuplicates: true,
    });
    const saved = await tx.presensiSiswa.findFirst({
      where: {
        sekolah_id: input.identity.sekolah_id,
        siswa_id: student.id,
        subject_schedule_id: schedule.id,
        presensi_date: input.presensiDate,
      },
      select: { id: true, status: true, scanned_at: true },
    });
    if (!saved) {
      throw new InternalServerErrorException(
        'Kehadiran siswa tidak dapat dikonfirmasi',
      );
    }
    if (saved.status !== StatusPresensiSiswa.HADIR) {
      throw new ConflictException(
        `Siswa sudah memiliki status ${STUDENT_STATUS_LABELS[saved.status]}. Koreksi melalui alur absensi yang berwenang.`,
      );
    }
    const context = this.scheduleIdentity(schedule);

    return {
      outcome: created.count === 1 ? 'tercatat' : 'sudah_tercatat',
      category: StudentAttendanceCategory.MATA_PELAJARAN,
      date: input.date,
      siswa: {
        id: student.id,
        name: student.name,
        nis: student.nis,
        kelas: student.kelas,
      },
      attendance_context: {
        category: StudentAttendanceCategory.MATA_PELAJARAN,
        subject_schedule: context,
        label: context.label,
      },
      presensi_siswa_id: saved.id,
      status: saved.status,
      status_label: STUDENT_STATUS_LABELS[saved.status],
      recorded_at: saved.scanned_at?.toISOString() ?? null,
      recorded_time: saved.scanned_at
        ? formatSchoolTime(saved.scanned_at, input.timezone)
        : null,
      recorded_time_available: saved.scanned_at !== null,
    };
  }

  private parseStudentQr(payload: string): string {
    const match = STUDENT_QR_PATTERN.exec(payload.trim());
    if (!match) {
      throw new BadRequestException('QR siswa tidak dikenali');
    }
    return match[1].toLowerCase();
  }

  private async assertHistoryAcademicYear(
    sekolahId: number,
    academicYearId?: number,
  ) {
    if (!academicYearId) return;
    const academicYear = await this.prisma.tahunAjaran.findFirst({
      where: {
        id: academicYearId,
        sekolah_id: sekolahId,
      },
      select: { id: true },
    });
    if (!academicYear) {
      throw new NotFoundException(
        'Tahun ajaran tidak tersedia pada sekolah ini',
      );
    }
  }

  private generalHistoryClass(record: {
    class_name_at_scan: string | null;
    class_snapshot_available: boolean;
  }) {
    return {
      available: record.class_snapshot_available,
      name: record.class_snapshot_available ? record.class_name_at_scan : null,
      display_name: record.class_snapshot_available
        ? (record.class_name_at_scan ?? 'Tanpa kelas saat scan')
        : 'Kelas saat scan tidak tersedia',
    };
  }

  private isDateWithinAcademicYear(
    date: string,
    academicYear: { start_date: string; end_date: string },
  ) {
    return date >= academicYear.start_date && date <= academicYear.end_date;
  }

  private async findOwnedSchedule(
    identity: MobileAttendanceIdentity,
    subjectScheduleId: number,
  ) {
    const schedule = await this.prisma.subjectSchedule.findFirst({
      where: {
        id: subjectScheduleId,
        sekolah_id: identity.sekolah_id,
        pegawai_id: identity.pegawai_id,
      },
      select: {
        id: true,
        kelas_id: true,
        tahun_ajaran_id: true,
        day: true,
        start_time: true,
        end_time: true,
        subject: { select: { name: true } },
        kelas: { select: { id: true, name: true } },
        room: { select: { name: true } },
        tahunAjaran: {
          select: {
            id: true,
            name: true,
            start_date: true,
            end_date: true,
          },
        },
      },
    });
    if (!schedule) {
      throw new NotFoundException('Jadwal tidak tersedia untuk akun ini');
    }
    return schedule;
  }

  private scheduleIdentity(schedule: {
    id: number;
    day: string;
    start_time: string;
    end_time: string;
    subject: { name: string | null };
    kelas: { id: number; name: string | null };
    room: { name: string | null };
    tahunAjaran?: {
      id: number;
      name: string | null;
      start_date: Date;
      end_date: Date;
    } | null;
  }) {
    return {
      id: schedule.id,
      day: schedule.day,
      start_time: schedule.start_time,
      end_time: schedule.end_time,
      subject_name: schedule.subject.name,
      kelas: schedule.kelas,
      room_name: schedule.room.name,
      tahun_ajaran: schedule.tahunAjaran
        ? {
            id: schedule.tahunAjaran.id,
            name: schedule.tahunAjaran.name,
            start_date: formatDateOnly(schedule.tahunAjaran.start_date),
            end_date: formatDateOnly(schedule.tahunAjaran.end_date),
          }
        : null,
      label: `${schedule.subject.name ?? 'Mata pelajaran'} • ${
        schedule.kelas.name ?? 'Kelas'
      } • ${schedule.start_time}–${schedule.end_time}`,
    };
  }

  private assertSchedulePeriod(
    schedule: {
      tahun_ajaran_id: number | null;
      tahunAjaran?: {
        start_date: Date;
        end_date: Date;
      } | null;
    },
    date: string,
  ) {
    if (schedule.tahun_ajaran_id === null || !schedule.tahunAjaran) {
      throw new BadRequestException(
        'Jadwal lama belum memiliki tahun ajaran. Hubungi admin untuk menetapkannya sebelum membuat presensi baru.',
      );
    }

    const presensiDate = toSchoolDateOnly(date);
    if (
      presensiDate.getTime() < schedule.tahunAjaran.start_date.getTime() ||
      presensiDate.getTime() > schedule.tahunAjaran.end_date.getTime()
    ) {
      throw new BadRequestException(
        'Tanggal presensi berada di luar rentang tahun ajaran jadwal.',
      );
    }
  }

  private assertScheduleDay(
    scheduleDay: string,
    date: string,
    timezone: string,
  ) {
    const expected = normalizeWorkDayName(
      getSchoolWeekdayName(getSchoolWeekdayIndex(date, timezone)),
    );
    if (normalizeWorkDayName(scheduleDay) !== expected) {
      throw new BadRequestException(
        'Tanggal yang dipilih tidak sesuai dengan hari jadwal',
      );
    }
  }

  private assertUniqueStudents(dto: SaveStudentAttendanceDto) {
    const ids = dto.entries.map((entry) => entry.siswa_id);
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException(
        'Setiap siswa hanya boleh muncul satu kali dalam batch',
      );
    }
  }
}
