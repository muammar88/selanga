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
  getSchoolWeekdayIndex,
  getSchoolWeekdayName,
  normalizeWorkDayName,
  parseSchoolDate,
  toSchoolDateOnly,
} from 'src/sekolah/common/time/school-timezone';
import { resolveCurrentAcademicYear } from 'src/sekolah/common/time/academic-year';
import {
  SaveStudentAttendanceDto,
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

@Injectable()
export class MobileStudentAttendanceService {
  constructor(private readonly prisma: PrismaService) {}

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
      const schedules = await this.prisma.subjectSchedule.findMany({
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
      });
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
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(
        'Gagal mengambil kelas yang memiliki riwayat absensi',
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
            siswa: { select: { id: true, name: true, nis: true } },
            subjectSchedule: {
              select: {
                id: true,
                day: true,
                start_time: true,
                end_time: true,
                subject: { select: { name: true } },
                kelas: { select: { id: true, name: true } },
                room: { select: { name: true } },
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
        items: items.map((record) => ({
          id: record.id,
          date: formatDateOnly(record.presensi_date),
          siswa: record.siswa,
          subject_schedule: this.scheduleIdentity(record.subjectSchedule),
          status: record.status,
          status_label: STUDENT_STATUS_LABELS[record.status],
          note: record.note,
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
