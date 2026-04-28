import { Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { plainToInstance } from 'class-transformer';
import { SummaryEntity } from './entities/summary.entity';
import { PeriodEntity } from './entities/period.entity';

@Injectable()
export class LaporanPpdbService {
  constructor(private prisma: PrismaService) {}

  async getSummary(uuid: string, ppdb_id?: number) {
    try {
      const where: any = {
        sekolah: {
          uuid,
        },
      };

      if (ppdb_id) {
        where.ppdb_id = Number(ppdb_id);
      }

      const [total, lulus, tidak_lulus, pending] = await Promise.all([
        this.prisma.pendaftarPpdb.count({ where }),
        this.prisma.pendaftarPpdb.count({
          where: { ...where, status_lulus: 'lulus' },
        }),
        this.prisma.pendaftarPpdb.count({
          where: { ...where, status_lulus: 'tidak_lulus' },
        }),
        this.prisma.pendaftarPpdb.count({
          where: { ...where, status_lulus: 'pending' },
        }),
      ]);

      const result = {
        total,
        lulus,
        tidak_lulus,
        pending,
      };

      return {
        data: plainToInstance(SummaryEntity, result, { excludeExtraneousValues: true }),
      };
    } catch (error) {
      console.error(error);
      throw new InternalServerErrorException('Gagal mengambil ringkasan laporan PPDB');
    }
  }

  async getPpdbPeriods(uuid: string) {
    try {
      const data = await this.prisma.ppdb.findMany({
        where: {
          sekolah: {
            uuid,
          },
        },
        orderBy: {
          created_at: 'desc',
        },
        include: {
          tahunAjaran: true,
        },
      });

      return {
        data: plainToInstance(PeriodEntity, data, { excludeExtraneousValues: true }),
      };
    } catch (error) {
      console.error(error);
      throw new InternalServerErrorException('Gagal mengambil data periode PPDB');
    }
  }
}
