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
import { PrismaService } from 'src/prisma/prisma.service';

import { CreateTahunAjaranDto } from './dto/create.dto';
import { UpdateTahunAjaranDto } from './dto/update.dto';
import { FindAllOption } from './entities/find-all-option.entity';
import { TahunAjaranEntity } from './entities/tahun-ajaran.entity';

import moment from 'moment';

const DATE_RANGE_MESSAGE =
  'Tanggal selesai tahun ajaran tidak boleh lebih awal dari tanggal mulai.';
const DATE_RANGE_CONSTRAINT = 'TahunAjaran_date_range_check';
const ACTIVE_INDEX = 'TahunAjaran_one_active_per_school';
const ACTIVE_CONFLICT_MESSAGE =
  'Tahun ajaran aktif lain baru saja diubah. Silakan muat ulang lalu coba lagi.';

type LockedTahunAjaran = {
  id: number;
  start_date: Date;
  end_date: Date;
  active: boolean;
};

@Injectable()
export class TahunAjaranService {
  constructor(private prisma: PrismaService) {}

  async create(sekolah_id: number, createTahunAjaranDto: CreateTahunAjaranDto) {
    const { startDate, endDate } = this.normalizeDateRange(
      createTahunAjaranDto.start_date,
      createTahunAjaranDto.end_date,
    );
    const active = createTahunAjaranDto.active ?? true;

    try {
      const tahunAjaran = await this.prisma.$transaction(async (tx) => {
        await this.lockSchool(tx, sekolah_id);

        if (active) {
          await tx.tahunAjaran.updateMany({
            where: { sekolah_id, active: true },
            data: { active: false },
          });
        }

        return tx.tahunAjaran.create({
          data: {
            sekolah_id,
            name: createTahunAjaranDto.name,
            start_date: startDate,
            end_date: endDate,
            active,
          },
        });
      });

      return this.toEntity(tahunAjaran);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (this.isDateRangeConstraintError(error)) {
        throw new BadRequestException(DATE_RANGE_MESSAGE);
      }
      if (this.isActiveIndexConflict(error)) {
        throw new ConflictException(ACTIVE_CONFLICT_MESSAGE);
      }
      throw new InternalServerErrorException('Gagal menambahkan tahun ajaran');
    }
  }

  async findAllOption(
    uuid: string,
  ): Promise<{ data: { list: FindAllOption[]; current_count: number } }> {
    try {
      const school = await this.prisma.sekolah.findUnique({
        where: { uuid },
        select: { id: true },
      });
      if (!school) {
        throw new NotFoundException('Sekolah tidak ditemukan');
      }

      const tahunAjarans = await this.prisma.tahunAjaran.findMany({
        where: { sekolah_id: school.id },
        orderBy: { start_date: 'desc' },
      });
      const list = tahunAjarans.map((tahunAjaran) => ({
        id: tahunAjaran.id,
        name: tahunAjaran.name,
        start_date: moment.utc(tahunAjaran.start_date).format('YYYY-MM-DD'),
        end_date: moment.utc(tahunAjaran.end_date).format('YYYY-MM-DD'),
        active: tahunAjaran.active,
        is_current: tahunAjaran.active,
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
    } catch {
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
    sekolah_id: number = rec.sekolah_id,
  ) {
    const normalizedStart =
      updateTahunAjaranDto.start_date === undefined
        ? undefined
        : this.normalizeDate(updateTahunAjaranDto.start_date, 'mulai');
    const normalizedEnd =
      updateTahunAjaranDto.end_date === undefined
        ? undefined
        : this.normalizeDate(updateTahunAjaranDto.end_date, 'akhir');
    if (
      normalizedStart &&
      normalizedEnd &&
      normalizedEnd.getTime() < normalizedStart.getTime()
    ) {
      throw new BadRequestException(DATE_RANGE_MESSAGE);
    }

    try {
      const tahunAjaran = await this.prisma.$transaction(async (tx) => {
        await this.lockSchool(tx, sekolah_id);
        const lockedYear = await this.lockYear(tx, rec.id, sekolah_id);
        const { startDate, endDate } = this.normalizeDateRange(
          normalizedStart ?? lockedYear.start_date,
          normalizedEnd ?? lockedYear.end_date,
        );
        const dateRangeChanged =
          normalizedStart !== undefined || normalizedEnd !== undefined;

        if (dateRangeChanged) {
          await this.lockSchedules(tx, rec.id);
          await this.assertAttendanceWithinRange(
            tx,
            rec.id,
            startDate,
            endDate,
          );
        }

        const data: Prisma.TahunAjaranUpdateInput = {};
        if (updateTahunAjaranDto.name !== undefined) {
          data.name = updateTahunAjaranDto.name;
        }
        if (normalizedStart !== undefined) {
          data.start_date = startDate;
        }
        if (normalizedEnd !== undefined) {
          data.end_date = endDate;
        }
        if (updateTahunAjaranDto.active !== undefined) {
          data.active = updateTahunAjaranDto.active;
        }

        if (updateTahunAjaranDto.active === true) {
          await tx.tahunAjaran.updateMany({
            where: {
              sekolah_id,
              active: true,
              id: { not: rec.id },
            },
            data: { active: false },
          });
        }

        return tx.tahunAjaran.update({
          where: { id: rec.id },
          data,
        });
      });

      return this.toEntity(tahunAjaran);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (this.isDateRangeConstraintError(error)) {
        throw new BadRequestException(DATE_RANGE_MESSAGE);
      }
      if (this.isActiveIndexConflict(error)) {
        throw new ConflictException(ACTIVE_CONFLICT_MESSAGE);
      }
      throw new InternalServerErrorException('Gagal memperbarui tahun ajaran');
    }
  }

  private async lockSchool(tx: Prisma.TransactionClient, sekolahId: number) {
    const school = await tx.$queryRaw<Array<{ id: number }>>(
      Prisma.sql`
        SELECT "id"
        FROM "Sekolah"
        WHERE "id" = ${sekolahId}
        FOR NO KEY UPDATE
      `,
    );
    if (school.length !== 1) {
      throw new NotFoundException('Sekolah tidak ditemukan');
    }
  }

  private async lockYear(
    tx: Prisma.TransactionClient,
    id: number,
    sekolahId: number,
  ) {
    const years = await tx.$queryRaw<LockedTahunAjaran[]>(
      Prisma.sql`
        SELECT "id", "start_date", "end_date", "active"
        FROM "TahunAjaran"
        WHERE "id" = ${id}
          AND "sekolah_id" = ${sekolahId}
        FOR UPDATE
      `,
    );
    if (years.length !== 1) {
      throw new NotFoundException('Tahun ajaran tidak ditemukan');
    }
    return years[0];
  }

  private async lockSchedules(tx: Prisma.TransactionClient, id: number) {
    await tx.$queryRaw<Array<{ id: number }>>(
      Prisma.sql`
        SELECT "id"
        FROM "SubjectSchedule"
        WHERE "tahun_ajaran_id" = ${id}
        ORDER BY "id"
        FOR UPDATE
      `,
    );
  }

  private async assertAttendanceWithinRange(
    tx: Prisma.TransactionClient,
    id: number,
    startDate: Date,
    endDate: Date,
  ) {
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
    active: boolean;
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

      const databaseError = error.meta?.database_error;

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

  private isActiveIndexConflict(error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') return true;
      if (error.code !== 'P2004') return false;

      const databaseError = error.meta?.database_error;
      return (
        typeof databaseError === 'string' &&
        databaseError.includes(ACTIVE_INDEX)
      );
    }

    return (
      error instanceof Prisma.PrismaClientUnknownRequestError &&
      error.message.includes('PostgresError { code: "23505"') &&
      error.message.includes(ACTIVE_INDEX)
    );
  }
}
