import {
  BadRequestException,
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

  async findAllOption(uuid: string): Promise<{ data: { list: any[] } }> {
    try {
      const where: Prisma.TahunAjaranWhereInput = {
        sekolah: {
          uuid,
        },
      };

      const tahunAjarans = await this.prisma.tahunAjaran.findMany({
        where,
        orderBy: { start_date: 'desc' },
        include: {
          sekolah: true,
        },
      });

      return {
        data: {
          list: plainToInstance(FindAllOption, tahunAjarans, {
            excludeExtraneousValues: true,
          }),
        },
      };
    } catch (error) {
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
      const tahunAjaran = await this.prisma.tahunAjaran.update({
        where: { id: rec.id },
        data,
      });

      return this.toEntity(tahunAjaran);
    } catch (error) {
      if (this.isDateRangeConstraintError(error)) {
        throw new BadRequestException(DATE_RANGE_MESSAGE);
      }
      throw new InternalServerErrorException('Gagal memperbarui tahun ajaran');
    }
  }

  async remove(rec: TahunAjaranEntity) {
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
