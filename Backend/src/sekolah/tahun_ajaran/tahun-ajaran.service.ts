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
import 'moment/locale/id';

moment.locale('id');

@Injectable()
export class TahunAjaranService {
  constructor(private prisma: PrismaService) {}

  async create(sekolah_id: number, createTahunAjaranDto: CreateTahunAjaranDto) {
    try {
      const tahunAjaran = await this.prisma.tahunAjaran.create({
        data: {
          sekolah_id,
          name: createTahunAjaranDto.name,
          start_date: new Date(createTahunAjaranDto.start_date),
          end_date: new Date(createTahunAjaranDto.end_date),
        },
      });

      return plainToInstance(TahunAjaranEntity, {
        ...tahunAjaran,
        start_date: moment(tahunAjaran.start_date).format('YYYY-MM-DD'),
        end_date: moment(tahunAjaran.end_date).format('YYYY-MM-DD'),
      });
    } catch (error) {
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
              start_date: moment(ta.start_date).format('YYYY-MM-DD'),
              end_date: moment(ta.end_date).format('YYYY-MM-DD'),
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
      start_date: moment(tahunAjaran.start_date).format('YYYY-MM-DD'),
      end_date: moment(tahunAjaran.end_date).format('YYYY-MM-DD'),
    });
  }

  async update(
    rec: TahunAjaranEntity,
    updateTahunAjaranDto: UpdateTahunAjaranDto,
  ) {
    try {
      const tahunAjaran = await this.prisma.tahunAjaran.update({
        where: { id: rec.id },
        data: {
          ...(updateTahunAjaranDto.name && { name: updateTahunAjaranDto.name }),
          ...(updateTahunAjaranDto.start_date && {
            start_date: new Date(updateTahunAjaranDto.start_date),
          }),
          ...(updateTahunAjaranDto.end_date && {
            end_date: new Date(updateTahunAjaranDto.end_date),
          }),
        },
      });

      return plainToInstance(TahunAjaranEntity, {
        ...tahunAjaran,
        start_date: moment(tahunAjaran.start_date).format('YYYY-MM-DD'),
        end_date: moment(tahunAjaran.end_date).format('YYYY-MM-DD'),
      });
    } catch (error) {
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
}
