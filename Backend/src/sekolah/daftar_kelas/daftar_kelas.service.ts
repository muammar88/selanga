import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateDaftarKelasDto } from './dto/create-daftar-kelas.dto';
import { UpdateDaftarKelasDto } from './dto/update-daftar-kelas.dto';
import { DaftarKelasEntity } from './entities/daftar-kelas.entity';

import moment from 'moment';
import 'moment/locale/id';

moment.locale('id');

@Injectable()
export class DaftarKelasService {
  constructor(private prisma: PrismaService) {}

  async findAll(
    uuid: string,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: { list: DaftarKelasEntity[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.KelasWhereInput = {
        sekolah: {
          uuid,
        },
        ...(search
          ? { name: { contains: search, mode: 'insensitive' as const } }
          : {}),
      };

      const [items, total] = await Promise.all([
        this.prisma.kelas.findMany({
          where,
          include: {
            stream: true,
          },
          orderBy: [{ name: 'asc' }],
          skip,
          take: Number(limit),
        }),
        this.prisma.kelas.count({ where }),
      ]);

      return {
        data: {
          list: plainToInstance(
            DaftarKelasEntity,
            items.map((item) => ({
              ...item,
              updated_at: item.updated_at
                ? moment(item.updated_at).format('DD MMMM YYYY HH:mm')
                : null,
            })),
          ),
          total,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal mengambil data daftar kelas',
      );
    }
  }

  async findOne(id: number, sekolah_id: number): Promise<DaftarKelasEntity> {
    try {
      const item = await this.prisma.kelas.findFirst({
        where: { id, sekolah_id },
        include: {
          stream: true,
        },
      });

      if (!item) {
        throw new NotFoundException(`Kelas dengan ID ${id} tidak ditemukan`);
      }

      return plainToInstance(DaftarKelasEntity, item);
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal mengambil detail kelas');
    }
  }

  async create(
    sekolah_id: number,
    createDaftarKelasDto: CreateDaftarKelasDto,
  ): Promise<DaftarKelasEntity> {
    try {
      await this.assertStreamInSchool(
        sekolah_id,
        createDaftarKelasDto.stream_id,
      );
      const item = await this.prisma.kelas.create({
        data: {
          sekolah_id,
          stream_id: createDaftarKelasDto.stream_id,
          level: createDaftarKelasDto.level,
          name: createDaftarKelasDto.name,
        },
        include: {
          stream: true,
        },
      });

      return plainToInstance(DaftarKelasEntity, item);
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      throw new InternalServerErrorException('Gagal membuat data kelas');
    }
  }

  async update(
    item: DaftarKelasEntity,
    updateDaftarKelasDto: UpdateDaftarKelasDto,
  ): Promise<DaftarKelasEntity> {
    try {
      if (updateDaftarKelasDto.stream_id !== undefined) {
        await this.assertStreamInSchool(
          item.sekolah_id,
          updateDaftarKelasDto.stream_id,
        );
      }
      const updated = await this.prisma.kelas.update({
        where: { id: item.id },
        data: updateDaftarKelasDto,
        include: {
          stream: true,
        },
      });

      return plainToInstance(DaftarKelasEntity, updated);
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      throw new InternalServerErrorException('Gagal memperbarui data kelas');
    }
  }

  async remove(item: DaftarKelasEntity): Promise<void> {
    try {
      await this.prisma.kelas.delete({
        where: { id: item.id },
      });
    } catch (error) {
      throw new InternalServerErrorException('Gagal menghapus data kelas');
    }
  }

  async getOptions(uuid: string) {
    try {
      return this.prisma.kelas.findMany({
        where: { sekolah: { uuid } },
        select: { id: true, name: true, level: true },
        orderBy: [{ name: 'asc' }],
      });
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil opsi kelas');
    }
  }

  private async assertStreamInSchool(sekolah_id: number, stream_id: number) {
    const stream = await this.prisma.stream.findFirst({
      where: { id: stream_id, sekolah_id },
      select: { id: true },
    });
    if (!stream) {
      throw new BadRequestException('Jurusan tidak ditemukan pada sekolah ini');
    }
  }
}
