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
import { CreateHariLiburDto } from './dto/create-hari-libur-tahunan.dto';
import { UpdateHariLiburDto } from './dto/update-hari-libur-tahunan.dto';
import { HariLiburTahunanEntity } from './entities/hari-libur-tahunan.entity';

moment.locale('id');

@Injectable()
export class HariLiburTahunanService {
  constructor(private prisma: PrismaService) {}

  async findAll(
    sekolah_id: number,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: { list: HariLiburTahunanEntity[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.AnnualHollidayWhereInput = {
        sekolah_id,
        ...(search
          ? { desc: { contains: search, mode: 'insensitive' as const } }
          : {}),
      };

      const [records, total] = await Promise.all([
        this.prisma.annualHolliday.findMany({
          where,
          orderBy: [{ month: 'asc' }, { day: 'asc' }],
          skip,
          take: Number(limit),
        }),
        this.prisma.annualHolliday.count({ where }),
      ]);

      return {
        data: {
          list: plainToInstance(
            HariLiburTahunanEntity,
            records.map((rec) => ({
              ...rec,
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

  async findOne(
    id: number,
    sekolah_id?: number,
  ): Promise<HariLiburTahunanEntity> {
    try {
      const rec = await this.prisma.annualHolliday.findFirst({
        where: { id, ...(sekolah_id ? { sekolah_id } : {}) },
      });

      if (!rec) {
        throw new NotFoundException(
          `Hari libur tahunan dengan ID ${id} tidak ditemukan`,
        );
      }

      return plainToInstance(HariLiburTahunanEntity, {
        ...rec,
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
  ): Promise<HariLiburTahunanEntity> {
    try {
      const rec = await this.prisma.annualHolliday.create({
        data: {
          sekolah_id,
          day: createHariLiburDto.day,
          month: createHariLiburDto.month,
          desc: createHariLiburDto.desc,
        },
      });

      return plainToInstance(HariLiburTahunanEntity, {
        ...rec,
        updated_at: rec.updated_at
          ? moment(rec.updated_at).format('DD MMMM YYYY HH:mm')
          : null,
      });
    } catch (error) {
      throw new InternalServerErrorException('Gagal membuat data hari libur');
    }
  }

  async update(
    rec: HariLiburTahunanEntity,
    updateHariLiburDto: UpdateHariLiburDto,
  ): Promise<HariLiburTahunanEntity> {
    try {
      const updated = await this.prisma.annualHolliday.update({
        where: { id: rec.id },
        data: {
          ...(updateHariLiburDto.day ? { day: updateHariLiburDto.day } : {}),
          ...(updateHariLiburDto.month
            ? { month: updateHariLiburDto.month }
            : {}),
          ...(updateHariLiburDto.desc !== undefined
            ? { desc: updateHariLiburDto.desc }
            : {}),
        },
      });

      return plainToInstance(HariLiburTahunanEntity, updated);
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal memperbarui data hari libur',
      );
    }
  }

  async remove(rec: HariLiburTahunanEntity): Promise<void> {
    try {
      await this.prisma.annualHolliday.delete({
        where: { id: rec.id },
      });
    } catch (error) {
      throw new InternalServerErrorException('Gagal menghapus data hari libur');
    }
  }
}
