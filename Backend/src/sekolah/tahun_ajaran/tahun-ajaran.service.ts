import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { PrismaService } from 'src/prisma/prisma.service';

import { CreateTahunAjaranDto } from './dto/create.dto';
import { UpdateTahunAjaranDto } from './dto/update.dto';
import { FindAllOption } from './entities/find-all-option.entity';
import { TahunAjaranEntity } from './entities/tahun-ajaran.entity';
import {
  DEFAULT_SCHOOL_TIMEZONE,
  getSchoolDateString,
  isSupportedSchoolTimezone,
  toSchoolDateOnly,
} from '../common/time/school-timezone';

import moment from 'moment';

const DATE_RANGE_MESSAGE =
  'Tanggal selesai tahun ajaran tidak boleh lebih awal dari tanggal mulai.';
const DATE_RANGE_CONSTRAINT = 'TahunAjaran_date_range_check';

@Injectable()
export class TahunAjaranService {
  constructor(private prisma: PrismaService) {}

  async create(sekolah_id: number, createTahunAjaranDto: CreateTahunAjaranDto) {
    const { startDate, endDate } = this.normalizeDateRange(
      createTahunAjaranDto.start_date,
      createTahunAjaranDto.end_date,
    );

    try {
      const tahunAjaran = await this.prisma.tahunAjaran.create({
        data: {
          sekolah_id,
          name: createTahunAjaranDto.name,
          start_date: startDate,
          end_date: endDate,
        },
      });

      return this.toEntity(tahunAjaran);
    } catch (error) {
      if (this.isDateRangeConstraintError(error)) {
        throw new BadRequestException(DATE_RANGE_MESSAGE);
      }
      throw new InternalServerErrorException('Gagal menambahkan tahun ajaran');
    }
  }

  async findAllOption(
    uuid: string,
  ): Promise<{ data: { list: any[]; current_count: number } }> {
    try {
      const school = await this.prisma.sekolah.findUnique({
        where: { uuid },
        select: { id: true, timezone: true },
      });
      if (!school) {
        throw new NotFoundException('Sekolah tidak ditemukan');
      }

      const tahunAjarans = await this.prisma.tahunAjaran.findMany({
        where: { sekolah_id: school.id },
        orderBy: { start_date: 'desc' },
      });
      const timezone =
        school.timezone && isSupportedSchoolTimezone(school.timezone)
          ? school.timezone
          : DEFAULT_SCHOOL_TIMEZONE;
      const today = toSchoolDateOnly(getSchoolDateString(new Date(), timezone));
      const list = tahunAjarans.map((tahunAjaran) => ({
        id: tahunAjaran.id,
        name: tahunAjaran.name,
        start_date: moment.utc(tahunAjaran.start_date).format('YYYY-MM-DD'),
        end_date: moment.utc(tahunAjaran.end_date).format('YYYY-MM-DD'),
        is_current:
          tahunAjaran.start_date.getTime() <= today.getTime() &&
          tahunAjaran.end_date.getTime() >= today.getTime(),
      }));

      return {
        data: {
          list: plainToInstance(FindAllOption, list, {
            excludeExtraneousValues: true,
          }),
          current_count: list.filter((item) => item.is_current).length,
        },
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException(
        'Gagal mengambil data opsi tahun ajaran',
      );
    }
  }

  async findAll(
    sekolah_id: number,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ) {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.TahunAjaranWhereInput = {
        sekolah_id,
        ...(search
          ? {
              name: {
                contains: search,
                mode: 'insensitive',
              },
            }
          : {}),
      };

      const [tahunAjarans, total] = await Promise.all([
        this.prisma.tahunAjaran.findMany({
          where,
          orderBy: { start_date: 'desc' },
          skip,
          take: Number(limit),
        }),
        this.prisma.tahunAjaran.count({ where }),
      ]);

      return {
        message: 'Success',
        data: {
          list: plainToInstance(
            TahunAjaranEntity,
            tahunAjarans.map((ta) => ({
              ...ta,
              start_date: moment.utc(ta.start_date).format('YYYY-MM-DD'),
              end_date: moment.utc(ta.end_date).format('YYYY-MM-DD'),
            })),
          ),
          total,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal mengambil data tahun ajaran',
      );
    }
  }

  async findOne(id: number, sekolah_id: number) {
    const tahunAjaran = await this.prisma.tahunAjaran.findFirst({
      where: { id, sekolah_id },
    });

    if (!tahunAjaran) {
      throw new NotFoundException(`Tahun ajaran tidak ditemukan`);
    }

    return plainToInstance(TahunAjaranEntity, {
      ...tahunAjaran,
      start_date: moment.utc(tahunAjaran.start_date).format('YYYY-MM-DD'),
      end_date: moment.utc(tahunAjaran.end_date).format('YYYY-MM-DD'),
    });
  }

  async update(
    rec: TahunAjaranEntity,
    updateTahunAjaranDto: UpdateTahunAjaranDto,
  ) {
    const startValue =
      updateTahunAjaranDto.start_date === undefined
        ? rec.start_date
        : updateTahunAjaranDto.start_date;
    const endValue =
      updateTahunAjaranDto.end_date === undefined
        ? rec.end_date
        : updateTahunAjaranDto.end_date;
    const { startDate, endDate } = this.normalizeDateRange(
      startValue,
      endValue,
    );
    const data: Prisma.TahunAjaranUpdateInput = {};

    if (updateTahunAjaranDto.name !== undefined) {
      data.name = updateTahunAjaranDto.name;
    }
    if (updateTahunAjaranDto.start_date !== undefined) {
      data.start_date = startDate;
    }
    if (updateTahunAjaranDto.end_date !== undefined) {
      data.end_date = endDate;
    }

    try {
      const dateRangeChanged =
        updateTahunAjaranDto.start_date !== undefined ||
        updateTahunAjaranDto.end_date !== undefined;
      const tahunAjaran = dateRangeChanged
        ? await this.updateDateRangeWithAttendanceGuard(
            rec.id,
            startDate,
            endDate,
            data,
          )
        : await this.prisma.tahunAjaran.update({
            where: { id: rec.id },
            data,
          });

      return this.toEntity(tahunAjaran);
    } catch (error) {
      if (error instanceof ConflictException) throw error;
      if (this.isDateRangeConstraintError(error)) {
        throw new BadRequestException(DATE_RANGE_MESSAGE);
      }
      throw new InternalServerErrorException('Gagal memperbarui tahun ajaran');
    }
  }

  private async updateDateRangeWithAttendanceGuard(
    id: number,
    startDate: Date,
    endDate: Date,
    data: Prisma.TahunAjaranUpdateInput,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const lockedYear = await tx.$queryRaw<Array<{ id: number }>>(
        Prisma.sql`
          SELECT "id"
          FROM "TahunAjaran"
          WHERE "id" = ${id}
          FOR UPDATE
        `,
      );
      if (lockedYear.length !== 1) {
        throw new NotFoundException('Tahun ajaran tidak ditemukan');
      }

      // Serialize with new attendance writes, which lock the same schedule rows.
      await tx.$queryRaw<Array<{ id: number }>>(
        Prisma.sql`
          SELECT "id"
          FROM "SubjectSchedule"
          WHERE "tahun_ajaran_id" = ${id}
          ORDER BY "id"
          FOR UPDATE
        `,
      );

      const outsideRangeWhere: Prisma.PresensiSiswaWhereInput = {
        subjectSchedule: { tahun_ajaran_id: id },
        OR: [
          { presensi_date: { lt: startDate } },
          { presensi_date: { gt: endDate } },
        ],
      };
      const [outsideCount, samples] = await Promise.all([
        tx.presensiSiswa.count({ where: outsideRangeWhere }),
        tx.presensiSiswa.findMany({
          where: outsideRangeWhere,
          orderBy: { presensi_date: 'asc' },
          take: 5,
          select: { presensi_date: true },
        }),
      ]);
      if (outsideCount > 0) {
        const dates = samples
          .map((item) => moment.utc(item.presensi_date).format('DD MMM YYYY'))
          .join(', ');
        throw new ConflictException(
          `Rentang tahun ajaran tidak dapat dipersempit karena ${outsideCount} absensi jadwal berada di luar ${moment.utc(startDate).format('DD MMM YYYY')} - ${moment.utc(endDate).format('DD MMM YYYY')}. Contoh tanggal: ${dates}.`,
        );
      }

      return tx.tahunAjaran.update({
        where: { id },
        data,
      });
    });
  }

  async remove(rec: TahunAjaranEntity) {
    const scheduleCount = await this.prisma.subjectSchedule.count({
      where: { tahun_ajaran_id: rec.id },
    });

    if (scheduleCount > 0) {
      throw new ConflictException(
        'Tahun ajaran tidak dapat dihapus karena masih digunakan oleh jadwal mata pelajaran.',
      );
    }

    const siswaCount = await this.prisma.siswa.count({
      where: { tahun_ajaran_id: rec.id },
    });

    if (siswaCount > 0) {
      throw new BadRequestException(
        'Tahun ajaran tidak dapat dihapus karena masih ada data siswa yang terkait. Silakan hapus atau pindahkan data siswa terlebih dahulu.',
      );
    }

    const ppdbCount = await this.prisma.ppdb.count({
      where: { tahun_ajaran_id: rec.id },
    });

    if (ppdbCount > 0) {
      throw new BadRequestException(
        'Tahun ajaran tidak dapat dihapus karena masih digunakan pada data PPDB.',
      );
    }

    try {
      await this.prisma.tahunAjaran.delete({
        where: { id: rec.id },
      });

      return {
        message: 'Tahun ajaran berhasil dihapus',
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw new ConflictException(
          'Tahun ajaran tidak dapat dihapus karena masih digunakan oleh data lain.',
        );
      }
      throw new InternalServerErrorException('Gagal menghapus tahun ajaran');
    }
  }

  private normalizeDateRange(startValue: unknown, endValue: unknown) {
    const startDate = this.normalizeDate(startValue, 'mulai');
    const endDate = this.normalizeDate(endValue, 'akhir');

    if (endDate.getTime() < startDate.getTime()) {
      throw new BadRequestException(DATE_RANGE_MESSAGE);
    }

    return { startDate, endDate };
  }

  private normalizeDate(value: unknown, field: 'mulai' | 'akhir') {
    if (value instanceof Date) {
      if (Number.isNaN(value.getTime())) {
        throw new BadRequestException(
          `Tanggal ${field} tahun ajaran tidak valid.`,
        );
      }

      return this.toUtcCalendarDate(value);
    }

    if (typeof value !== 'string') {
      throw new BadRequestException(
        `Tanggal ${field} tahun ajaran tidak valid.`,
      );
    }

    const normalizedValue = value.endsWith('z')
      ? `${value.slice(0, -1)}Z`
      : value;
    const parsed = moment.utc(normalizedValue, moment.ISO_8601, true);

    if (!parsed.isValid()) {
      throw new BadRequestException(
        `Tanggal ${field} tahun ajaran tidak valid.`,
      );
    }

    return new Date(Date.UTC(parsed.year(), parsed.month(), parsed.date()));
  }

  private toUtcCalendarDate(value: Date) {
    return new Date(
      Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()),
    );
  }

  private toEntity(tahunAjaran: {
    id: number;
    sekolah_id: number;
    name: string | null;
    start_date: Date;
    end_date: Date;
    created_at: Date;
    updated_at: Date;
  }) {
    return plainToInstance(TahunAjaranEntity, {
      ...tahunAjaran,
      start_date: moment.utc(tahunAjaran.start_date).format('YYYY-MM-DD'),
      end_date: moment.utc(tahunAjaran.end_date).format('YYYY-MM-DD'),
    });
  }

  private isDateRangeConstraintError(error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code !== 'P2004') {
        return false;
      }

      const databaseError = (error.meta as Record<string, unknown> | undefined)
        ?.database_error;

      return (
        typeof databaseError === 'string' &&
        databaseError.includes(DATE_RANGE_CONSTRAINT)
      );
    }

    return (
      error instanceof Prisma.PrismaClientUnknownRequestError &&
      error.message.includes('PostgresError { code: "23514"') &&
      error.message.includes('check constraint') &&
      error.message.includes(DATE_RANGE_CONSTRAINT)
    );
  }
}
