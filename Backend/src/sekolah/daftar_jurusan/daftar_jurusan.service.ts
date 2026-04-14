import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateDaftarJurusanDto } from './dto/create-daftar-jurusan.dto';
import { UpdateDaftarJurusanDto } from './dto/update-daftar-jurusan.dto';
import { DaftarJurusanEntity } from './entities/daftar-jurusan.entity';

import moment from 'moment';
import 'moment/locale/id';

moment.locale('id');

@Injectable()
export class DaftarJurusanService {
  constructor(private prisma: PrismaService) {}

  async findAll(
    uuid: string,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: { list: DaftarJurusanEntity[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.StreamWhereInput = {
        sekolah: {
          uuid,
        },
        ...(search
          ? { name: { contains: search, mode: 'insensitive' as const } }
          : {}),
      };

      const [streams, total] = await Promise.all([
        this.prisma.stream.findMany({
          where,
          orderBy: {
            created_at: 'desc',
          },
          skip,
          take: Number(limit),
        }),
        this.prisma.stream.count({ where }),
      ]);

      return {
        data: {
          list: plainToInstance(
            DaftarJurusanEntity,
            streams.map((stream) => ({
              ...stream,
              updated_at: stream.updated_at
                ? moment(stream.updated_at).format('DD MMMM YYYY HH:mm')
                : null,
            })),
          ),
          total,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal mengambil data daftar jurusan',
      );
    }
  }

  async findOne(id: number, sekolah_id?: number): Promise<DaftarJurusanEntity> {
    try {
      const room = await this.prisma.stream.findFirst({
        where: { id, ...(sekolah_id ? { sekolah_id } : {}) },
      });

      if (!room) {
        throw new NotFoundException(`Jurusan dengan ID ${id} tidak ditemukan`);
      }

      return plainToInstance(DaftarJurusanEntity, room);
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal mengambil detail jurusan');
    }
  }

  async create(
    sekolah_id: number,
    createDaftarJurusanDto: CreateDaftarJurusanDto,
  ): Promise<DaftarJurusanEntity> {
    try {
      const stream = await this.prisma.stream.create({
        data: {
          sekolah_id,
          name: createDaftarJurusanDto.name,
        },
      });

      return plainToInstance(DaftarJurusanEntity, stream);
    } catch (error) {
      throw new InternalServerErrorException('Gagal membuat data jurusan');
    }
  }

  async update(
    stream: DaftarJurusanEntity,
    updateDaftarJurusanDto: UpdateDaftarJurusanDto,
  ): Promise<DaftarJurusanEntity> {
    try {
      const updated = await this.prisma.stream.update({
        where: { id: stream.id },
        data: updateDaftarJurusanDto,
      });

      return plainToInstance(DaftarJurusanEntity, updated);
    } catch (error) {
      throw new InternalServerErrorException('Gagal memperbarui data jurusan');
    }
  }

  async remove(stream: DaftarJurusanEntity): Promise<void> {
    try {
      await this.prisma.stream.delete({
        where: { id: stream.id },
      });
    } catch (error) {
      throw new InternalServerErrorException('Gagal menghapus data jurusan');
    }
  }

  async findAllForDropdown(
    sekolah_id: number,
  ): Promise<{ data: DaftarJurusanEntity[] }> {
    try {
      const streams = await this.prisma.stream.findMany({
        where: { sekolah_id },
        orderBy: { name: 'asc' },
      });

      return {
        data: plainToInstance(DaftarJurusanEntity, streams),
      };
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal mengambil data dropdown jurusan',
      );
    }
  }
}
