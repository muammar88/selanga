import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateDaftarRuanganDto } from './dto/create-daftar-ruangan.dto';
import { UpdateDaftarRuanganDto } from './dto/update-daftar-ruangan.dto';
import { DaftarRuanganEntity } from './entities/daftar-ruangan.entity';

import moment from 'moment';
import 'moment/locale/id';

moment.locale('id');

@Injectable()
export class DaftarRuanganService {
  constructor(private prisma: PrismaService) {}

  async findAll(
    sekolah_id: number,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: { list: DaftarRuanganEntity[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.RoomWhereInput = {
        sekolah_id,
        ...(search
          ? { name: { contains: search, mode: 'insensitive' as const } }
          : {}),
      };

      const [rooms, total] = await Promise.all([
        this.prisma.room.findMany({
          where,
          orderBy: {
            created_at: 'desc',
          },
          skip,
          take: Number(limit),
        }),
        this.prisma.room.count({ where }),
      ]);

      return {
        data: {
          list: plainToInstance(
            DaftarRuanganEntity,
            rooms.map((room) => ({
              ...room,
              updated_at: room.updated_at
                ? moment(room.updated_at).format('DD MMMM YYYY HH:mm')
                : null,
            })),
          ),
          total,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal mengambil data daftar ruangan',
      );
    }
  }

  async findOne(id: number, sekolah_id?: number): Promise<DaftarRuanganEntity> {
    try {
      const room = await this.prisma.room.findFirst({
        where: { id, ...(sekolah_id ? { sekolah_id } : {}) },
      });

      if (!room) {
        throw new NotFoundException(`Ruangan dengan ID ${id} tidak ditemukan`);
      }

      return plainToInstance(DaftarRuanganEntity, room);
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal mengambil detail ruangan');
    }
  }

  async create(
    sekolah_id: number,
    createDaftarRuanganDto: CreateDaftarRuanganDto,
  ): Promise<DaftarRuanganEntity> {
    try {
      const room = await this.prisma.room.create({
        data: {
          sekolah_id,
          name: createDaftarRuanganDto.name,
        },
      });

      return plainToInstance(DaftarRuanganEntity, room);
    } catch (error) {
      throw new InternalServerErrorException('Gagal membuat data ruangan');
    }
  }

  async update(
    room: DaftarRuanganEntity,
    updateDaftarRuanganDto: UpdateDaftarRuanganDto,
  ): Promise<DaftarRuanganEntity> {
    try {
      const updated = await this.prisma.room.update({
        where: { id: room.id },
        data: updateDaftarRuanganDto,
      });

      return plainToInstance(DaftarRuanganEntity, updated);
    } catch (error) {
      throw new InternalServerErrorException('Gagal memperbarui data ruangan');
    }
  }

  async remove(room: DaftarRuanganEntity): Promise<void> {
    try {
      await this.prisma.room.delete({
        where: { id: room.id },
      });
    } catch (error) {
      throw new InternalServerErrorException('Gagal menghapus data ruangan');
    }
  }

  async getOptions(sekolah_id: number) {
    try {
      return this.prisma.room.findMany({
        where: { sekolah_id },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      });
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil opsi ruangan');
    }
  }
}
