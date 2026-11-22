import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { resolveCurrentAcademicYear } from '../common/time/academic-year';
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
    const period = await resolveCurrentAcademicYear(
      this.prisma,
      sekolahId,
    );
    if (!period.academic_year) {
      return {
        list: [],
        total: 0,
        period_status: 'tidak_ada_tahun_ajaran',
        academic_year: null,
      };
    }

    const where = {
      sekolah_id: sekolahId,
      pegawai_id: pegawaiId,
      tahun_ajaran_id: period.academic_year.id,
    };

    const [list, total] = await Promise.all([
      this.prisma.subjectSchedule.findMany({
        where,
        orderBy: [
          { day: 'asc' },
          { start_time: 'asc' },
          { id: 'asc' },
        ],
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
      period_status: 'tersedia',
      academic_year: period.academic_year,
    };
  }
}
