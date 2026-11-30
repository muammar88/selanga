import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateAbsensiSiswaDto } from './dto/create-absensi_siswa.dto';
import { UpdateAbsensiSiswaDto } from './dto/update-absensi_siswa.dto';
import { AbsensiSiswaHistoryQueryDto } from './dto/absensi-siswa-history-query.dto';
import {
  DEFAULT_SCHOOL_TIMEZONE,
  formatDateOnly,
  formatSchoolTime,
  getSchoolWeekdayIndex,
  getSchoolWeekdayName,
  isSupportedSchoolTimezone,
  normalizeWorkDayName,
  toSchoolDateOnly,
} from '../common/time/school-timezone';
import { resolveMonthRange } from '../common/time/month-range';

@Injectable()
export class AbsensiSiswaService {
  constructor(private prisma: PrismaService) {}

  async findAll(uuid: string, query: AbsensiSiswaHistoryQueryDto) {
    try {
      const school = await this.prisma.sekolah.findFirst({
        where: { uuid },
        select: { id: true, timezone: true },
      });
      if (!school) throw new NotFoundException('Sekolah tidak ditemukan');
      await this.assertHistoryAcademicYear(
        school.id,
        query.tahun_ajaran_id,
      );

      const timezone = isSupportedSchoolTimezone(school.timezone)
        ? school.timezone
        : DEFAULT_SCHOOL_TIMEZONE;
      const range = resolveMonthRange(query.month, timezone);
      return query.category === 'umum'
        ? await this.findGeneralHistory(school.id, timezone, range, query)
        : await this.findSubjectHistory(school.id, timezone, range, query);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      console.error(error);
      throw new InternalServerErrorException('Gagal mengambil data absensi siswa');
    }
  }

  private async findSubjectHistory(
    sekolahId: number,
    timezone: string,
    range: ReturnType<typeof resolveMonthRange>,
    query: AbsensiSiswaHistoryQueryDto,
  ) {
    const where: Prisma.PresensiSiswaWhereInput = {
      sekolah_id: sekolahId,
      presensi_date: { gte: range.start, lte: range.end },
      ...(query.search
        ? {
            siswa: {
              name: { contains: query.search, mode: 'insensitive' },
            },
          }
        : {}),
      subjectSchedule: {
        sekolah_id: sekolahId,
        ...(query.tahun_ajaran_id
          ? { tahun_ajaran_id: query.tahun_ajaran_id }
          : {}),
      },
    };
    const [records, total, statusGroups] = await Promise.all([
      this.prisma.presensiSiswa.findMany({
        where,
        orderBy: [{ presensi_date: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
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
              pegawai: { select: { id: true, name: true, photo: true } },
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

    return {
      data: {
        list: records.map((record) => ({
          record_key: `mata_pelajaran:${record.id}`,
          category: 'mata_pelajaran',
          id: record.id,
          presensi_date: formatDateOnly(record.presensi_date),
          siswa: record.siswa,
          subjectSchedule: {
            ...record.subjectSchedule,
            tahunAjaran: record.subjectSchedule.tahunAjaran
              ? {
                  ...record.subjectSchedule.tahunAjaran,
                  start_date: formatDateOnly(
                    record.subjectSchedule.tahunAjaran.start_date,
                  ),
                  end_date: formatDateOnly(
                    record.subjectSchedule.tahunAjaran.end_date,
                  ),
                }
              : null,
          },
          status: record.status,
          note: record.note,
          scanned_at: record.scanned_at?.toISOString() ?? null,
          scanned_time: record.scanned_at
            ? formatSchoolTime(record.scanned_at, timezone)
            : null,
          scanned_time_available: record.scanned_at !== null,
          recorded_by: record.recordedByPegawai,
        })),
        total,
        page: query.page,
        limit: query.limit,
        category: 'mata_pelajaran',
        scope_label: 'Riwayat absensi mata pelajaran sekolah',
        month: range.month,
        tahun_ajaran_id: query.tahun_ajaran_id ?? null,
        timezone,
        summary: this.historySummary(total, statusGroups),
      },
    };
  }

  private async findGeneralHistory(
    sekolahId: number,
    timezone: string,
    range: ReturnType<typeof resolveMonthRange>,
    query: AbsensiSiswaHistoryQueryDto,
  ) {
    const where: Prisma.PresensiSiswaUmumWhereInput = {
      sekolah_id: sekolahId,
      presensi_date: { gte: range.start, lte: range.end },
      ...(query.tahun_ajaran_id
        ? { tahun_ajaran_id: query.tahun_ajaran_id }
        : {}),
      ...(query.search
        ? {
            siswa: {
              name: { contains: query.search, mode: 'insensitive' },
            },
          }
        : {}),
    };
    const [records, total, statusGroups] = await Promise.all([
      this.prisma.presensiSiswaUmum.findMany({
        where,
        orderBy: [
          { presensi_date: 'desc' },
          { scanned_at: 'desc' },
          { id: 'desc' },
        ],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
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

    return {
      data: {
        list: records.map((record) => {
          const classAtScan = this.generalHistoryClass(record);
          return {
            record_key: `umum:${record.id}`,
            category: 'umum',
            id: record.id,
            presensi_date: formatDateOnly(record.presensi_date),
            siswa: record.siswa,
            jenis_absensi_umum: record.jenisAbsensiUmum,
            tahun_ajaran: {
              ...record.tahunAjaran,
              start_date: formatDateOnly(record.tahunAjaran.start_date),
              end_date: formatDateOnly(record.tahunAjaran.end_date),
            },
            status: record.status,
            scanned_at: record.scanned_at.toISOString(),
            scanned_time: formatSchoolTime(record.scanned_at, timezone),
            scanned_time_available: true,
            recorded_by: record.recordedByPegawai,
            current_kelas: record.siswa.kelas,
            class_name_at_scan: record.class_name_at_scan,
            class_snapshot_available: record.class_snapshot_available,
            class_at_scan: classAtScan,
          };
        }),
        total,
        page: query.page,
        limit: query.limit,
        category: 'umum',
        scope_label: 'Riwayat absensi umum sekolah',
        month: range.month,
        tahun_ajaran_id: query.tahun_ajaran_id ?? null,
        timezone,
        summary: this.historySummary(total, statusGroups),
      },
    };
  }

  private historySummary(
    total: number,
    statusGroups: Array<{
      status: 'HADIR' | 'IZIN' | 'SAKIT' | 'ALPHA';
      _count: { _all: number };
    }>,
  ) {
    const counts = new Map(
      statusGroups.map((group) => [group.status, group._count._all]),
    );
    const hadir = counts.get('HADIR') ?? 0;
    return {
      total_records: total,
      hadir,
      izin: counts.get('IZIN') ?? 0,
      sakit: counts.get('SAKIT') ?? 0,
      alpha: counts.get('ALPHA') ?? 0,
      present_percentage:
        total === 0 ? null : Number(((hadir / total) * 100).toFixed(2)),
      percentage_denominator: 'saved_attendance_record',
      label: 'Hadir dari catatan tersimpan',
      explanation:
        'Siswa yang belum tercatat tidak termasuk perhitungan.',
    };
  }

  private async assertHistoryAcademicYear(
    sekolahId: number,
    academicYearId?: number,
  ) {
    if (!academicYearId) return;
    const year = await this.prisma.tahunAjaran.findFirst({
      where: { id: academicYearId, sekolah_id: sekolahId },
      select: { id: true },
    });
    if (!year) {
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
      name: record.class_snapshot_available
        ? record.class_name_at_scan
        : null,
      display_name: record.class_snapshot_available
        ? (record.class_name_at_scan ?? 'Tanpa kelas saat scan')
        : 'Kelas saat scan tidak tersedia',
    };
  }

  async findOne(id: number, sekolah_id: number) {
    try {
      return await this.prisma.presensiSiswa.findFirst({
        where: { id, sekolah_id },
        include: {
          recordedByPegawai: {
            select: { id: true, name: true },
          },
        },
      });
    } catch (error) {
      console.error(error);
      throw new InternalServerErrorException('Gagal mengambil data absensi siswa');
    }
  }

  async create(uuid: string, createDto: CreateAbsensiSiswaDto) {
    try {
      const sekolah = await this.prisma.sekolah.findUnique({
        where: { uuid },
        select: { id: true, timezone: true },
      });
      if (!sekolah) throw new NotFoundException('Sekolah tidak ditemukan');

      const presensiDate = toSchoolDateOnly(createDto.presensi_date);
      const timezone =
        sekolah.timezone && isSupportedSchoolTimezone(sekolah.timezone)
          ? sekolah.timezone
          : DEFAULT_SCHOOL_TIMEZONE;
      const expectedDay = normalizeWorkDayName(
        getSchoolWeekdayName(
          getSchoolWeekdayIndex(
            createDto.presensi_date.slice(0, 10),
            timezone,
          ),
        ),
      );

      return await this.prisma.$transaction(async (tx) => {
        const locked = await tx.$queryRaw<Array<{ id: number }>>(
          Prisma.sql`
            SELECT "id"
            FROM "SubjectSchedule"
            WHERE "id" = ${createDto.subject_schedule_id}
              AND "sekolah_id" = ${sekolah.id}
            FOR UPDATE
          `,
        );
        if (locked.length !== 1) {
          throw new NotFoundException(
            'Jadwal mata pelajaran tidak tersedia pada sekolah ini',
          );
        }

        const schedule = await tx.subjectSchedule.findFirst({
          where: {
            id: createDto.subject_schedule_id,
            sekolah_id: sekolah.id,
          },
          select: {
            id: true,
            kelas_id: true,
            tahun_ajaran_id: true,
            day: true,
            tahunAjaran: {
              select: { start_date: true, end_date: true },
            },
          },
        });
        if (!schedule) {
          throw new NotFoundException(
            'Jadwal mata pelajaran tidak tersedia pada sekolah ini',
          );
        }
        if (schedule.tahun_ajaran_id === null || !schedule.tahunAjaran) {
          throw new BadRequestException(
            'Jadwal lama belum memiliki tahun ajaran. Tetapkan tahun melalui halaman Jadwal Mata Pelajaran sebelum membuat presensi baru.',
          );
        }
        if (
          presensiDate.getTime() <
            schedule.tahunAjaran.start_date.getTime() ||
          presensiDate.getTime() > schedule.tahunAjaran.end_date.getTime()
        ) {
          throw new BadRequestException(
            'Tanggal presensi berada di luar rentang tahun ajaran jadwal.',
          );
        }
        if (normalizeWorkDayName(schedule.day) !== expectedDay) {
          throw new BadRequestException(
            'Tanggal presensi tidak sesuai dengan hari jadwal.',
          );
        }

        const student = await tx.siswa.findFirst({
          where: {
            id: createDto.siswa_id,
            sekolah_id: sekolah.id,
            kelas_id: schedule.kelas_id,
            status: 'aktif',
          },
          select: { id: true },
        });
        if (!student) {
          throw new BadRequestException(
            'Siswa tidak aktif atau tidak berasal dari kelas jadwal ini.',
          );
        }

        return tx.presensiSiswa.create({
          data: {
            ...createDto,
            sekolah_id: sekolah.id,
            presensi_date: presensiDate,
          },
        });
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (error instanceof RangeError) {
        throw new BadRequestException('Tanggal presensi tidak valid.');
      }
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Presensi siswa untuk jadwal dan tanggal ini sudah tersimpan.',
        );
      }
      console.error(error);
      throw new InternalServerErrorException('Gagal membuat absensi siswa');
    }
  }

  async remove(id: number, sekolah_id: number) {
    try {
      const result = await this.prisma.presensiSiswa.deleteMany({
        where: { id, sekolah_id },
      });
      if (result.count !== 1) {
        throw new NotFoundException('Absensi siswa tidak ditemukan');
      }
      return { message: 'Absensi siswa berhasil dihapus' };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      console.error(error);
      throw new InternalServerErrorException('Gagal menghapus absensi siswa');
    }
  }
}
