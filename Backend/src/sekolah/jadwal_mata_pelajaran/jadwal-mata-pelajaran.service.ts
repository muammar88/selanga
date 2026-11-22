import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import moment from 'moment';
import { PrismaService } from 'src/prisma/prisma.service';
import { resolveAcademicYearForDate } from '../common/time/academic-year';
import {
  getSchoolWeekdayIndex,
  getSchoolWeekdayName,
  normalizeWorkDayName,
  parseSchoolDate,
} from '../common/time/school-timezone';
import { AssignJadwalTahunAjaranDto } from './dto/assign-jadwal-tahun-ajaran.dto';
import { CreateJadwalMataPelajaranDto } from './dto/create-jadwal-mata-pelajaran.dto';
import { FindJadwalAbsensiDto } from './dto/find-jadwal-absensi.dto';
import { FindJadwalDaySummaryDto } from './dto/find-jadwal-day-summary.dto';
import { FindJadwalMataPelajaranDto } from './dto/find-jadwal-mata-pelajaran.dto';
import { UpdateJadwalMataPelajaranDto } from './dto/update-jadwal-mata-pelajaran.dto';
import {
  DayEnum,
  SubjectScheduleEntity,
} from './entities/subject-schedule-findAll.entity';
import { toPegawaiPhotoUrl } from '../pegawai/pegawai-photo';

moment.locale('id');

const scheduleRelations = {
  subject: {
    select: {
      name: true,
    },
  },
  pegawai: {
    select: {
      name: true,
      photo: true,
    },
  },
  kelas: {
    select: {
      name: true,
      _count: {
        select: {
          siswa: true,
        },
      },
    },
  },
  room: {
    select: {
      name: true,
    },
  },
  tahunAjaran: {
    select: {
      id: true,
      name: true,
      start_date: true,
      end_date: true,
    },
  },
} satisfies Prisma.SubjectScheduleInclude;

type SubjectScheduleWithSafeRelations = Prisma.SubjectScheduleGetPayload<{
  include: typeof scheduleRelations;
}>;

type ScheduleValues = {
  tahun_ajaran_id?: number;
  subject_id: number;
  pegawai_id: number;
  kelas_id: number;
  room_id: number;
  day: DayEnum;
  start_time: string;
  end_time: string;
};

type ScheduleOverlapValues = Pick<
  ScheduleValues,
  'kelas_id' | 'day' | 'start_time' | 'end_time'
> & {
  tahun_ajaran_id: number | null;
};

export type ScheduleReadAccess = {
  role: string;
  pegawai_id: number;
};

@Injectable()
export class JadwalMataPelajaranService {
  constructor(private readonly prisma: PrismaService) {}

  private transformEntity(subjectSchedule: SubjectScheduleWithSafeRelations) {
    return plainToInstance(SubjectScheduleEntity, {
      id: subjectSchedule.id,
      sekolah_id: subjectSchedule.sekolah_id,
      subject_id: subjectSchedule.subject_id,
      pegawai_id: subjectSchedule.pegawai_id,
      tahun_ajaran_id: subjectSchedule.tahun_ajaran_id,
      kelas_id: subjectSchedule.kelas_id,
      room_id: subjectSchedule.room_id,
      day: subjectSchedule.day,
      start_time: subjectSchedule.start_time,
      end_time: subjectSchedule.end_time,
      created_at: subjectSchedule.created_at,
      jumlah_siswa: subjectSchedule.kelas?._count?.siswa || 0,
      updated_at: subjectSchedule.updated_at
        ? moment(subjectSchedule.updated_at).format('DD MMMM YYYY HH:mm')
        : null,
      subject: subjectSchedule.subject
        ? { name: subjectSchedule.subject.name }
        : undefined,
      pegawai: subjectSchedule.pegawai
        ? {
            name: subjectSchedule.pegawai.name,
            photo: toPegawaiPhotoUrl(
              subjectSchedule.sekolah_id,
              subjectSchedule.pegawai.photo,
            ),
          }
        : undefined,
      kelas: subjectSchedule.kelas
        ? { name: subjectSchedule.kelas.name }
        : undefined,
      room: subjectSchedule.room
        ? { name: subjectSchedule.room.name }
        : undefined,
      tahunAjaran: subjectSchedule.tahunAjaran
        ? {
            id: subjectSchedule.tahunAjaran.id,
            name: subjectSchedule.tahunAjaran.name,
            start_date: moment
              .utc(subjectSchedule.tahunAjaran.start_date)
              .format('YYYY-MM-DD'),
            end_date: moment
              .utc(subjectSchedule.tahunAjaran.end_date)
              .format('YYYY-MM-DD'),
          }
        : null,
    });
  }

  async findAll(
    sekolah_id: number,
    filters: FindJadwalMataPelajaranDto,
    access: ScheduleReadAccess,
  ) {
    try {
      const {
        search,
        tahun_ajaran_id,
        kelas_id,
        day,
        pegawai_id,
        belum_tahun_ajaran,
        page = 1,
        limit = 10,
      } = filters;

      if (belum_tahun_ajaran && tahun_ajaran_id) {
        throw new BadRequestException(
          'Mode jadwal legacy tidak boleh digabung dengan filter tahun ajaran.',
        );
      }
      if (!belum_tahun_ajaran && (!tahun_ajaran_id || !kelas_id)) {
        throw new BadRequestException(
          'Tahun ajaran dan kelas wajib dipilih sebelum memuat jadwal.',
        );
      }

      if (tahun_ajaran_id && kelas_id) {
        const [year, kelas] = await Promise.all([
          this.prisma.tahunAjaran.findFirst({
            where: { id: tahun_ajaran_id, sekolah_id },
            select: { id: true },
          }),
          this.prisma.kelas.findFirst({
            where: { id: kelas_id, sekolah_id },
            select: { id: true },
          }),
        ]);
        if (!year || !kelas) {
          throw new BadRequestException(
            'Tahun ajaran atau kelas tidak tersedia pada sekolah ini.',
          );
        }
      }

      const where: Prisma.SubjectScheduleWhereInput = {
        sekolah_id,
        ...(belum_tahun_ajaran
          ? { tahun_ajaran_id: null }
          : { tahun_ajaran_id, kelas_id }),
        ...(!belum_tahun_ajaran && day ? { day } : {}),
        ...(access.role === 'pegawai'
          ? { pegawai_id: access.pegawai_id }
          : pegawai_id
            ? { pegawai_id }
            : {}),
        ...(search
          ? {
              OR: [
                {
                  subject: {
                    name: {
                      contains: search,
                      mode: 'insensitive',
                    },
                  },
                },
                {
                  kelas: {
                    name: {
                      contains: search,
                      mode: 'insensitive',
                    },
                  },
                },
              ],
            }
          : {}),
      };

      const [subjectSchedules, total] = await Promise.all([
        this.prisma.subjectSchedule.findMany({
          where,
          orderBy: [{ start_time: 'asc' }, { day: 'asc' }, { id: 'asc' }],
          skip: (page - 1) * limit,
          take: limit,
          include: scheduleRelations,
        }),
        this.prisma.subjectSchedule.count({ where }),
      ]);

      return {
        message: 'Success',
        data: {
          list: subjectSchedules.map((schedule) =>
            this.transformEntity(schedule),
          ),
          total,
          legacy: Boolean(belum_tahun_ajaran),
        },
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(
        'Gagal mengambil data jadwal mata pelajaran',
      );
    }
  }

  async findOne(id: number, sekolah_id: number, access: ScheduleReadAccess) {
    const subjectSchedule = await this.prisma.subjectSchedule.findFirst({
      where: {
        id,
        sekolah_id,
        ...(access.role === 'pegawai' ? { pegawai_id: access.pegawai_id } : {}),
      },
      include: scheduleRelations,
    });

    if (!subjectSchedule) {
      throw new NotFoundException(
        `Jadwal mata pelajaran dengan ID ${id} tidak ditemukan`,
      );
    }

    return {
      message: 'Success',
      data: this.transformEntity(subjectSchedule),
    };
  }

  async findAttendanceOptions(
    sekolah_id: number,
    query: FindJadwalAbsensiDto,
    access: ScheduleReadAccess,
  ) {
    try {
      parseSchoolDate(query.tanggal);
      const [school, kelas] = await Promise.all([
        this.prisma.sekolah.findUnique({
          where: { id: sekolah_id },
          select: { timezone: true },
        }),
        this.prisma.kelas.findFirst({
          where: { id: query.kelas_id, sekolah_id },
          select: { id: true },
        }),
      ]);
      if (!kelas) {
        throw new BadRequestException('Kelas tidak tersedia pada sekolah ini.');
      }
      const period = await resolveAcademicYearForDate(
        this.prisma,
        sekolah_id,
        query.tanggal,
        school?.timezone,
      );
      if (!period.academic_year) {
        return {
          message: 'Success',
          data: {
            list: [],
            academic_year: null,
            date: query.tanggal,
          },
        };
      }

      const day = normalizeWorkDayName(
        getSchoolWeekdayName(
          getSchoolWeekdayIndex(query.tanggal, period.timezone),
        ),
      ) as DayEnum;
      const schedules = await this.prisma.subjectSchedule.findMany({
        where: {
          sekolah_id,
          tahun_ajaran_id: period.academic_year.id,
          kelas_id: query.kelas_id,
          day,
          ...(access.role === 'pegawai'
            ? { pegawai_id: access.pegawai_id }
            : {}),
        },
        orderBy: [{ start_time: 'asc' }, { id: 'asc' }],
        include: scheduleRelations,
      });
      return {
        message: 'Success',
        data: {
          list: schedules.map((schedule) => this.transformEntity(schedule)),
          academic_year: period.academic_year,
          date: query.tanggal,
        },
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (error instanceof RangeError) {
        throw new BadRequestException('Tanggal tidak valid.');
      }
      throw new InternalServerErrorException(
        'Gagal mengambil pilihan jadwal absensi',
      );
    }
  }

  async findDaySummary(sekolah_id: number, query: FindJadwalDaySummaryDto) {
    try {
      const year = await this.prisma.tahunAjaran.findFirst({
        where: {
          id: query.tahun_ajaran_id,
          sekolah_id,
        },
        select: { id: true },
      });
      if (!year) {
        throw new NotFoundException(
          'Tahun ajaran tidak ditemukan pada sekolah ini.',
        );
      }

      const [classes, groupedCounts] = await Promise.all([
        this.prisma.kelas.findMany({
          where: { sekolah_id },
          select: { id: true, name: true, level: true },
          orderBy: [{ name: 'asc' }, { id: 'asc' }],
        }),
        this.prisma.subjectSchedule.groupBy({
          by: ['kelas_id', 'day'],
          where: {
            sekolah_id,
            tahun_ajaran_id: query.tahun_ajaran_id,
          },
          _count: { _all: true },
        }),
      ]);
      const classIds = new Set(classes.map((kelas) => kelas.id));
      return {
        message: 'Success',
        data: {
          tahun_ajaran_id: year.id,
          classes,
          counts: groupedCounts
            .filter((count) => classIds.has(count.kelas_id))
            .map((count) => ({
              kelas_id: count.kelas_id,
              day: count.day,
              count: count._count._all,
            })),
        },
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(
        'Gagal mengambil rekap hari tanpa jadwal',
      );
    }
  }

  async create(sekolah_id: number, dto: CreateJadwalMataPelajaranDto) {
    this.assertTimeRange(dto.start_time, dto.end_time);
    await this.assertRelationsBelongToSchool(sekolah_id, dto, true);

    try {
      const subjectSchedule = await this.prisma.$transaction(async (tx) => {
        await this.lockScheduleClassMutations(tx, sekolah_id, dto.kelas_id);
        await this.assertNoScheduleOverlap(tx, sekolah_id, dto);

        return tx.subjectSchedule.create({
          data: {
            sekolah_id,
            ...dto,
          },
          include: scheduleRelations,
        });
      });

      return {
        message: 'Jadwal mata pelajaran berhasil ditambahkan',
        data: this.transformEntity(subjectSchedule),
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.throwMutationError(error, 'Gagal menambahkan jadwal mata pelajaran');
    }
  }

  async update(
    id: number,
    sekolah_id: number,
    dto: UpdateJadwalMataPelajaranDto,
  ) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const schedule = await this.lockSchedule(tx, id, sekolah_id);
        const hasChanges = Object.values(dto).some(
          (value) => value !== undefined,
        );
        const attendanceCount = await tx.presensiSiswa.count({
          where: {
            sekolah_id,
            subject_schedule_id: schedule.id,
          },
        });

        if (attendanceCount > 0 && hasChanges) {
          throw new ConflictException(
            'Jadwal ini sudah memiliki riwayat absensi dan tidak dapat diubah. Buat jadwal baru untuk perubahan mata pelajaran, guru, ruangan, hari, atau jam.',
          );
        }

        const finalValues: ScheduleValues = {
          subject_id: dto.subject_id ?? schedule.subject_id,
          pegawai_id: dto.pegawai_id ?? schedule.pegawai_id,
          kelas_id: schedule.kelas_id,
          tahun_ajaran_id: schedule.tahun_ajaran_id ?? undefined,
          room_id: dto.room_id ?? schedule.room_id,
          day: (dto.day ?? schedule.day) as DayEnum,
          start_time: dto.start_time ?? schedule.start_time,
          end_time: dto.end_time ?? schedule.end_time,
        };
        this.assertTimeRange(finalValues.start_time, finalValues.end_time);
        await this.assertRelationsBelongToSchool(
          sekolah_id,
          finalValues,
          false,
          tx,
        );
        await this.lockScheduleClassMutations(
          tx,
          sekolah_id,
          finalValues.kelas_id,
        );
        await this.assertNoScheduleOverlap(
          tx,
          sekolah_id,
          {
            ...finalValues,
            tahun_ajaran_id: schedule.tahun_ajaran_id,
          },
          schedule.id,
        );

        const updated = await tx.subjectSchedule.update({
          where: { id: schedule.id },
          data: {
            ...(dto.subject_id !== undefined
              ? { subject_id: dto.subject_id }
              : {}),
            ...(dto.pegawai_id !== undefined
              ? { pegawai_id: dto.pegawai_id }
              : {}),
            ...(dto.room_id !== undefined ? { room_id: dto.room_id } : {}),
            ...(dto.day !== undefined ? { day: dto.day } : {}),
            ...(dto.start_time !== undefined
              ? { start_time: dto.start_time }
              : {}),
            ...(dto.end_time !== undefined ? { end_time: dto.end_time } : {}),
          },
          include: scheduleRelations,
        });

        return {
          message: 'Jadwal mata pelajaran berhasil diperbarui',
          data: this.transformEntity(updated),
        };
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.throwMutationError(error, 'Gagal memperbarui jadwal mata pelajaran');
    }
  }

  async assignAcademicYear(
    id: number,
    sekolah_id: number,
    dto: AssignJadwalTahunAjaranDto,
  ) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        // Match year-range updates: lock the year before any schedule rows.
        const year = await this.lockAcademicYear(
          tx,
          dto.tahun_ajaran_id,
          sekolah_id,
        );
        const schedule = await this.lockSchedule(tx, id, sekolah_id);
        if (schedule.tahun_ajaran_id !== null) {
          throw new ConflictException(
            'Jadwal ini sudah memiliki tahun ajaran dan tidak dapat dipindahkan.',
          );
        }

        const outsideRangeWhere: Prisma.PresensiSiswaWhereInput = {
          sekolah_id,
          subject_schedule_id: schedule.id,
          OR: [
            { presensi_date: { lt: year.start_date } },
            { presensi_date: { gt: year.end_date } },
          ],
        };
        const [outsideCount, outsideSamples] = await Promise.all([
          tx.presensiSiswa.count({ where: outsideRangeWhere }),
          tx.presensiSiswa.findMany({
            where: outsideRangeWhere,
            orderBy: { presensi_date: 'asc' },
            take: 5,
            select: { presensi_date: true },
          }),
        ]);
        if (outsideCount > 0) {
          const dates = outsideSamples
            .map((item) => moment.utc(item.presensi_date).format('DD MMM YYYY'))
            .join(', ');
          throw new ConflictException(
            `Tahun ajaran tidak dapat ditetapkan karena ${outsideCount} absensi berada di luar rentang ${moment.utc(year.start_date).format('DD MMM YYYY')} - ${moment.utc(year.end_date).format('DD MMM YYYY')}. Contoh tanggal: ${dates}.`,
          );
        }

        const changed = await tx.subjectSchedule.updateMany({
          where: {
            id: schedule.id,
            sekolah_id,
            tahun_ajaran_id: null,
          },
          data: { tahun_ajaran_id: year.id },
        });
        if (changed.count !== 1) {
          throw new ConflictException(
            'Tahun ajaran jadwal sudah diubah oleh proses lain. Muat ulang data.',
          );
        }

        const updated = await tx.subjectSchedule.findFirstOrThrow({
          where: { id: schedule.id, sekolah_id },
          include: scheduleRelations,
        });
        return {
          message: `Tahun ajaran ${year.name ?? year.id} berhasil ditetapkan.`,
          data: this.transformEntity(updated),
        };
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(
          'Jadwal mata pelajaran tidak lagi tersedia.',
        );
      }
      throw new InternalServerErrorException(
        'Gagal menetapkan tahun ajaran pada jadwal',
      );
    }
  }

  async remove(id: number, sekolah_id: number) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const schedule = await this.lockSchedule(tx, id, sekolah_id);
        const attendanceCount = await tx.presensiSiswa.count({
          where: {
            sekolah_id,
            subject_schedule_id: schedule.id,
          },
        });
        if (attendanceCount > 0) {
          throw new ConflictException(
            'Jadwal mata pelajaran tidak dapat dihapus karena sudah memiliki riwayat absensi.',
          );
        }

        await tx.subjectSchedule.delete({
          where: { id: schedule.id },
        });
        return {
          message: 'Jadwal mata pelajaran berhasil dihapus',
        };
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.throwMutationError(error, 'Gagal menghapus jadwal mata pelajaran');
    }
  }

  private async lockScheduleClassMutations(
    tx: Prisma.TransactionClient,
    sekolah_id: number,
    kelas_id: number,
  ) {
    await tx.$queryRaw(Prisma.sql`
      WITH schedule_lock AS MATERIALIZED (
        SELECT pg_advisory_xact_lock(
          hashtext('subject_schedule_class_mutation'),
          hashtext(${`${sekolah_id}:${kelas_id}`})
        )
      )
      SELECT 1 AS locked
      FROM schedule_lock
    `);
  }

  private async assertNoScheduleOverlap(
    client: PrismaService | Prisma.TransactionClient,
    sekolah_id: number,
    values: ScheduleOverlapValues,
    excludeId?: number,
  ) {
    const conflict = await client.subjectSchedule.findFirst({
      where: {
        sekolah_id,
        tahun_ajaran_id: values.tahun_ajaran_id,
        kelas_id: values.kelas_id,
        day: values.day,
        start_time: {
          lt: values.end_time,
        },
        end_time: {
          gt: values.start_time,
        },
        ...(excludeId !== undefined
          ? {
              id: {
                not: excludeId,
              },
            }
          : {}),
      },
      select: {
        start_time: true,
        end_time: true,
        subject: {
          select: {
            name: true,
          },
        },
      },
    });

    if (conflict) {
      const subjectName = conflict.subject?.name
        ? ` mata pelajaran ${conflict.subject.name}`
        : ' jadwal lain';
      throw new ConflictException(
        `Waktu jadwal beririsan dengan${subjectName} pada ${conflict.start_time}-${conflict.end_time}. Silakan pilih waktu lain.`,
      );
    }
  }

  private async lockSchedule(
    tx: Prisma.TransactionClient,
    id: number,
    sekolah_id: number,
  ) {
    const locked = await tx.$queryRaw<
      Array<{
        id: number;
        tahun_ajaran_id: number | null;
        subject_id: number;
        pegawai_id: number;
        kelas_id: number;
        room_id: number;
        day: DayEnum;
        start_time: string;
        end_time: string;
      }>
    >(Prisma.sql`
      SELECT
        "id",
        "tahun_ajaran_id",
        "subject_id",
        "pegawai_id",
        "kelas_id",
        "room_id",
        "day",
        "start_time",
        "end_time"
      FROM "SubjectSchedule"
      WHERE "id" = ${id}
        AND "sekolah_id" = ${sekolah_id}
      FOR UPDATE
    `);
    const schedule = locked[0];
    if (!schedule) {
      throw new NotFoundException(
        `Jadwal mata pelajaran dengan ID ${id} tidak ditemukan`,
      );
    }
    return schedule;
  }

  private async lockAcademicYear(
    tx: Prisma.TransactionClient,
    id: number,
    sekolah_id: number,
  ) {
    const locked = await tx.$queryRaw<Array<{ id: number }>>(
      Prisma.sql`
        SELECT "id"
        FROM "TahunAjaran"
        WHERE "id" = ${id}
          AND "sekolah_id" = ${sekolah_id}
        FOR UPDATE
      `,
    );
    if (locked.length !== 1) {
      throw new BadRequestException(
        'Tahun ajaran tujuan tidak tersedia pada sekolah ini.',
      );
    }
    return tx.tahunAjaran.findFirstOrThrow({
      where: {
        id,
        sekolah_id,
      },
      select: {
        id: true,
        name: true,
        start_date: true,
        end_date: true,
      },
    });
  }

  private async assertRelationsBelongToSchool(
    sekolah_id: number,
    values: ScheduleValues,
    requireYear: boolean,
    client: PrismaService | Prisma.TransactionClient = this.prisma,
  ) {
    const [subject, pegawai, kelas, room] = await Promise.all([
      client.subject.findFirst({
        where: { id: values.subject_id, sekolah_id },
        select: { id: true },
      }),
      client.pegawai.findFirst({
        where: { id: values.pegawai_id, sekolah_id },
        select: { id: true },
      }),
      client.kelas.findFirst({
        where: { id: values.kelas_id, sekolah_id },
        select: { id: true },
      }),
      client.room.findFirst({
        where: { id: values.room_id, sekolah_id },
        select: { id: true },
      }),
    ]);

    if (!subject || !pegawai || !kelas || !room) {
      throw new BadRequestException(
        'Mata pelajaran, guru, kelas, dan ruangan harus berasal dari sekolah ini.',
      );
    }

    if (requireYear) {
      if (!values.tahun_ajaran_id) {
        throw new BadRequestException('Tahun ajaran harus diisi.');
      }
      const year = await client.tahunAjaran.findFirst({
        where: {
          id: values.tahun_ajaran_id,
          sekolah_id,
        },
        select: { id: true },
      });
      if (!year) {
        throw new BadRequestException(
          'Tahun ajaran harus berasal dari sekolah ini.',
        );
      }
    }
  }

  private assertTimeRange(startTime: string, endTime: string) {
    if (startTime >= endTime) {
      throw new BadRequestException(
        'Waktu selesai harus lebih lambat dari waktu mulai.',
      );
    }
  }

  private throwMutationError(error: unknown, fallback: string): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2003') {
        throw new BadRequestException(
          'Relasi jadwal tidak valid untuk sekolah ini.',
        );
      }
      if (error.code === 'P2025') {
        throw new NotFoundException(
          'Jadwal mata pelajaran tidak lagi tersedia.',
        );
      }
    }
    throw new InternalServerErrorException(fallback);
  }
}
