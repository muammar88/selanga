import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import moment from 'moment';
moment.locale('id');

@Injectable()
export class JadwalMengajarPegawaiService {
  constructor(private prisma: PrismaService) {}

  private transformEntity(s: any) {
    return {
      id: s.id,
      day: s.day,
      start_time: s.start_time,
      end_time: s.end_time,
      subject: s.subject ? { name: s.subject.name } : null,
      kelas: s.kelas ? { name: s.kelas.name } : null,
      room: s.room ? { name: s.room.name } : null,
      created_at: s.created_at,
      updated_at: s.updated_at ? moment(s.updated_at).format('DD MMMM YYYY HH:mm') : null,
    };
  }

  async getJadwal(
    pegawaiId: number,
    sekolahId: number,
    page: number = 1,
    limit: number = 10,
  ) {
    const skip = (page - 1) * limit;

    const where = {
      sekolah_id: sekolahId,
      pegawai_id: pegawaiId,
    };

    const [list, total] = await Promise.all([
      this.prisma.subjectSchedule.findMany({
        where,
        orderBy: { created_at: 'asc' },
        skip,
        take: Number(limit),
        include: {
          subject: true,
          kelas: true,
          room: true,
        },
      }),
      this.prisma.subjectSchedule.count({ where }),
    ]);

    return {
      list: list.map((s) => this.transformEntity(s)),
      total,
    };
  }
}
