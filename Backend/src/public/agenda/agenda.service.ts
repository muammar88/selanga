import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class AgendaService {
  constructor(private prisma: PrismaService) {}

  async findList(uuid: string, page = 1, limit = 10, search?: string, filter?: string) {
    const sekolah = await this.prisma.sekolah.findUnique({
      where: { uuid },
      select: { id: true },
    });

    if (!sekolah) throw new NotFoundException('Sekolah tidak ditemukan');

    const where: any = {
      sekolah_id: sekolah.id,
      is_active: true,
    };

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const now = new Date();

    if (filter === 'mendatang') {
      where.start_date = { gt: now };
    } else if (filter === 'berlangsung') {
      where.start_date = { lte: now };
      where.OR = [
        { end_date: { gte: now } },
        { end_date: null },
      ];
    } else if (filter === 'selesai') {
      where.end_date = { lt: now };
    }

    const skip = (page - 1) * limit;

    const [list, total, countSemua, countMendatang, countBerlangsung, countSelesai] = await Promise.all([
      this.prisma.agenda.findMany({
        where,
        orderBy: { start_date: 'asc' },
        skip,
        take: Number(limit),
        select: {
          id: true,
          title: true,
          description: true,
          start_date: true,
          end_date: true,
          is_all_day: true,
          is_active: true,
          created_at: true,
        },
      }),
      this.prisma.agenda.count({ where }),
      this.prisma.agenda.count({ where: { sekolah_id: sekolah.id, is_active: true } }),
      this.prisma.agenda.count({ where: { sekolah_id: sekolah.id, is_active: true, start_date: { gt: now } } }),
      this.prisma.agenda.count({ 
        where: { 
          sekolah_id: sekolah.id, 
          is_active: true, 
          start_date: { lte: now },
          OR: [
            { end_date: { gte: now } },
            { end_date: null },
          ]
        } 
      }),
      this.prisma.agenda.count({ where: { sekolah_id: sekolah.id, is_active: true, end_date: { lt: now } } }),
    ]);

    return {
      data: {
        list,
        total,
        countByStatus: {
          semua: countSemua,
          mendatang: countMendatang,
          berlangsung: countBerlangsung,
          selesai: countSelesai,
        },
        currentPage: page,
        limit,
        totalPage: Math.ceil(total / limit),
      },
    };
  }
}
