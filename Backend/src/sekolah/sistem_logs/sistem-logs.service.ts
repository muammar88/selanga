import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import moment from 'moment';
import 'moment/locale/id';
import { PrismaService } from 'src/prisma/prisma.service';

moment.locale('id');

@Injectable()
export class SistemLogsService {
  constructor(private prisma: PrismaService) {}

  async findAll(
    sekolah_id: number,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: { list: any[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.LogsWhereInput = {
        sekolah_id,
        ...(search
          ? {
              OR: [
                { action: { contains: search, mode: 'insensitive' as const } },
                { module: { contains: search, mode: 'insensitive' as const } },
                {
                  description: {
                    contains: search,
                    mode: 'insensitive' as const,
                  },
                },
              ],
            }
          : {}),
      };

      const [logs, total] = await Promise.all([
        this.prisma.logs.findMany({
          where,
          orderBy: {
            created_at: 'desc',
          },
          skip,
          take: Number(limit),
        }),
        this.prisma.logs.count({ where }),
      ]);

      return {
        data: {
          list: logs.map((log) => ({
            ...log,
            created_at_formatted: moment(log.created_at).format(
              'DD MMMM YYYY HH:mm:ss',
            ),
          })),
          total,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil data logs');
    }
  }
}
