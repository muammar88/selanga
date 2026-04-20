import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { SekolahService } from './../sekolah.service';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { plainToInstance } from 'class-transformer';
import { FindAllPPDB } from './entities/find_all_ppdb.entity';

import moment from 'moment';
import 'moment/locale/id';

moment.locale('id');

@Injectable()
export class PpdbService {
  constructor(
    private prisma: PrismaService,
    @Inject(forwardRef(() => SekolahService))
    private sekolahService: SekolahService,
  ) {}

  async findAll(
    uuid: string,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: { list: any[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.PpdbWhereInput = {
        sekolah: {
          uuid,
        },
        ...(search
          ? {
              name: {
                contains: search,
                mode: 'insensitive',
              },
            }
          : {}),
      };

      const [ppdbs, total] = await Promise.all([
        this.prisma.ppdb.findMany({
          where,
          orderBy: { name: 'asc' },
          skip,
          take: Number(limit),
          include: {
            sekolah: true,
            tahunAjaran: true,
          },
        }),
        this.prisma.ppdb.count({
          where,
        }),
      ]);

      return {
        data: {
          list: plainToInstance(
            FindAllPPDB,
            ppdbs.map((ppdb) => ({
              ...ppdb,
              start_date: ppdb.start_date
                ? moment(ppdb.start_date).format('DD MMMM YYYY')
                : null,
              end_date: ppdb.end_date
                ? moment(ppdb.end_date).format('DD MMMM YYYY')
                : null,
              updated_at: ppdb.updated_at
                ? moment(ppdb.updated_at).format('DD MMMM YYYY HH:mm')
                : null,
            })),
            { excludeExtraneousValues: true },
          ),
          total,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil data ppdb');
    }
  }

  async remove(uuid: string, id: number) {
    const sekolah_id = await this.sekolahService.getSekolahId(uuid);

    const existing = await this.prisma.ppdb.findFirst({
      where: { id, sekolah_id },
    });

    if (!existing) {
      throw new NotFoundException(`Ppdb dengan ID ${id} tidak ditemukan`);
    }

    try {
      await this.prisma.ppdb.delete({
        where: { id },
      });

      return {
        message: 'Ppdb berhasil dihapus',
      };
    } catch (error) {
      console.log('----------------------------');
      console.log('Error fetching PPDB data:', error);
      console.log('----------------------------');
      throw new InternalServerErrorException('Gagal menghapus Ppdb');
    }
  }
}
