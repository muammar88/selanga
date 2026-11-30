import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateEkstrakulikulerDto } from './dto/create-ekstrakulikuler.dto';
import { UpdateEkstrakulikulerDto } from './dto/update-ekstrakulikuler.dto';
import { EkstrakulikulerEntity } from './entities/ekstrakulikuler.entity';

import moment from 'moment';
import 'moment/locale/id';

moment.locale('id');

@Injectable()
export class EkstrakulikulerService {
  constructor(private prisma: PrismaService) {}

  async findAll(
    uuid: string,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: { list: EkstrakulikulerEntity[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.EkstrakurikulerWhereInput = {
        sekolah: {
          uuid,
        },
        ...(search
          ? { name: { contains: search, mode: 'insensitive' as const } }
          : {}),
      };

      const [items, total] = await Promise.all([
        this.prisma.ekstrakurikuler.findMany({
          where,
          orderBy: [{ name: 'asc' }],
          skip,
          take: Number(limit),
        }),
        this.prisma.ekstrakurikuler.count({ where }),
      ]);

      return {
        data: {
          list: plainToInstance(
            EkstrakulikulerEntity,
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
        'Gagal mengambil data ekstrakurikuler',
      );
    }
  }

  async findOne(
    id: number,
    sekolah_id: number,
  ): Promise<EkstrakulikulerEntity> {
    try {
      const item = await this.prisma.ekstrakurikuler.findFirst({
        where: { id, sekolah_id },
      });

      if (!item) {
        throw new NotFoundException(`Ekstrakurikuler dengan ID ${id} tidak ditemukan`);
      }

      return plainToInstance(EkstrakulikulerEntity, item);
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal mengambil detail ekstrakurikuler');
    }
  }

  async create(
    sekolah_id: number,
    createDto: CreateEkstrakulikulerDto,
  ): Promise<EkstrakulikulerEntity> {
    try {
      const item = await this.prisma.ekstrakurikuler.create({
        data: {
          sekolah_id,
          name: createDto.name,
          description: createDto.description,
          schedule: createDto.schedule,
          coach: createDto.coach,
          image: createDto.image,
        },
      });

      return plainToInstance(EkstrakulikulerEntity, item);
    } catch (error) {
      throw new InternalServerErrorException('Gagal membuat data ekstrakurikuler');
    }
  }

  async update(
    item: EkstrakulikulerEntity,
    updateDto: UpdateEkstrakulikulerDto,
  ): Promise<EkstrakulikulerEntity> {
    try {
      const updated = await this.prisma.ekstrakurikuler.update({
        where: { id: item.id },
        data: updateDto,
      });

      return plainToInstance(EkstrakulikulerEntity, updated);
    } catch (error) {
      throw new InternalServerErrorException('Gagal memperbarui data ekstrakurikuler');
    }
  }

  async remove(item: EkstrakulikulerEntity): Promise<void> {
    try {
      await this.prisma.ekstrakurikuler.delete({
        where: { id: item.id },
      });
    } catch (error) {
      throw new InternalServerErrorException('Gagal menghapus data ekstrakurikuler');
    }
  }

  async getOptions(uuid: string) {
    try {
      return this.prisma.ekstrakurikuler.findMany({
        where: { sekolah: { uuid } },
        select: { id: true, name: true },
        orderBy: [{ name: 'asc' }],
      });
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil opsi ekstrakurikuler');
    }
  }
}
