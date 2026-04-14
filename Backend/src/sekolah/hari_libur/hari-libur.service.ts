import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import moment from 'moment';
import 'moment/locale/id';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateHariLiburDto } from './dto/create-hari-libur.dto';
import { UpdateHariLiburDto } from './dto/update-hari-libur.dto';
import { HariLiburEntity } from './entities/hari-libur.entity';

moment.locale('id');

@Injectable()
export class HariLiburService {
  constructor(private prisma: PrismaService) {}

  async findAll(
    sekolah_id: number,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: { list: HariLiburEntity[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.OneTimeHollidayWhereInput = {
        sekolah_id,
        ...(search
          ? { desc: { contains: search, mode: 'insensitive' as const } }
          : {}),
      };

      const [records, total] = await Promise.all([
        this.prisma.oneTimeHolliday.findMany({
          where,
          orderBy: {
            holiday: 'asc',
          },
          skip,
          take: Number(limit),
        }),
        this.prisma.oneTimeHolliday.count({ where }),
      ]);

      return {
        data: {
          list: plainToInstance(
            HariLiburEntity,
            records.map((rec) => ({
              ...rec,
              holiday: rec.holiday
                ? moment(rec.holiday).format('YYYY-MM-DD')
                : null,
              updated_at: rec.updated_at
                ? moment(rec.updated_at).format('DD MMMM YYYY HH:mm')
                : null,
            })),
          ),
          total,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil data hari libur');
    }
  }

  async findOne(id: number, sekolah_id?: number): Promise<HariLiburEntity> {
    try {
      const rec = await this.prisma.oneTimeHolliday.findFirst({
        where: { id, ...(sekolah_id ? { sekolah_id } : {}) },
      });

      if (!rec) {
        throw new NotFoundException(
          `Hari libur dengan ID ${id} tidak ditemukan`,
        );
      }

      return plainToInstance(HariLiburEntity, {
        ...rec,
        holiday: rec.holiday ? moment(rec.holiday).format('YYYY-MM-DD') : null,
        updated_at: rec.updated_at
          ? moment(rec.updated_at).format('DD MMMM YYYY HH:mm')
          : null,
      });
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException(
        'Gagal mengambil detail hari libur',
      );
    }
  }

  async create(
    sekolah_id: number,
    createHariLiburDto: CreateHariLiburDto,
  ): Promise<HariLiburEntity> {
    try {
      const rec = await this.prisma.oneTimeHolliday.create({
        data: {
          sekolah_id,
          holiday: new Date(createHariLiburDto.holiday),
          desc: createHariLiburDto.desc,
        },
      });

      return plainToInstance(HariLiburEntity, {
        ...rec,
        holiday: rec.holiday ? moment(rec.holiday).format('YYYY-MM-DD') : null,
        updated_at: rec.updated_at
          ? moment(rec.updated_at).format('DD MMMM YYYY HH:mm')
          : null,
      });
    } catch (error) {
      throw new InternalServerErrorException('Gagal membuat data hari libur');
    }
  }

  async update(
    rec: HariLiburEntity,
    updateHariLiburDto: UpdateHariLiburDto,
  ): Promise<HariLiburEntity> {
    try {
      const updated = await this.prisma.oneTimeHolliday.update({
        where: { id: rec.id },
        data: {
          ...(updateHariLiburDto.holiday
            ? { holiday: new Date(updateHariLiburDto.holiday) }
            : {}),
          ...(updateHariLiburDto.desc !== undefined
            ? { desc: updateHariLiburDto.desc }
            : {}),
        },
      });

      return plainToInstance(HariLiburEntity, updated);
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal memperbarui data hari libur',
      );
    }
  }

  async remove(rec: HariLiburEntity): Promise<void> {
    try {
      await this.prisma.oneTimeHolliday.delete({
        where: { id: rec.id },
      });
    } catch (error) {
      throw new InternalServerErrorException('Gagal menghapus data hari libur');
    }
  }

  // async findAllForDropdown(
  //   sekolah_id: number,
  // ): Promise<{ data: HariLiburEntity[] }> {
  //   try {
  //     const records = await this.prisma.oneTimeHolliday.findMany({
  //       where: { sekolah_id },
  //       orderBy: { holiday: 'asc' },
  //     });

  //     return {
  //       data: plainToInstance(HariLiburEntity, records),
  //     };
  //   } catch (error) {
  //     throw new InternalServerErrorException(
  //       'Gagal mengambil data dropdown hari libur',
  //     );
  //   }
  // }
}
