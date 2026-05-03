import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { FilterLaporanPresensiDto } from './dto/filter-laporan-presensi.dto';
import { plainToInstance } from 'class-transformer';
import { LaporanPresensiEntity, SummaryLaporanPresensiEntity } from './entities/laporan-presensi.entity';
import moment from 'moment';

@Injectable()
export class LaporanPresensiService {
  constructor(private prisma: PrismaService) {}

  async getReport(sekolah_id: number, filters: FilterLaporanPresensiDto) {
    try {
      const { date_start, date_end, pegawai_id } = filters;

      const where: any = {
        sekolah_id,
      };

      if (pegawai_id) {
        where.pegawai_id = Number(pegawai_id);
      }

      const dateFilter: any = {};
      if (date_start) {
        dateFilter.gte = new Date(date_start);
      }
      if (date_end) {
        dateFilter.lte = new Date(date_end);
      }

      if (Object.keys(dateFilter).length > 0) {
        where.presensi_date = dateFilter;
      }

      const presensis = await this.prisma.presensi.findMany({
        where,
        include: {
          pegawai: {
            include: {
              jabatanSekolah: true,
            },
          },
        },
        orderBy: {
          presensi_date: 'desc',
        },
      });

      // Fetch permits in the same range
      const permitWhere: any = {
        sekolah_id,
      };
      if (pegawai_id) {
        permitWhere.pegawai_id = Number(pegawai_id);
      }
      
      const permits = await this.prisma.permit.findMany({
        where: {
          ...permitWhere,
          OR: [
            {
              start_permit_date: {
                lte: date_end ? new Date(date_end) : new Date(),
                gte: date_start ? new Date(date_start) : new Date(0),
              }
            },
            {
              end_permit_date: {
                lte: date_end ? new Date(date_end) : new Date(),
                gte: date_start ? new Date(date_start) : new Date(0),
              }
            }
          ]
        },
        include: {
          pegawai: {
             include: {
               jabatanSekolah: true
             }
          }
        }
      });

      const reportData: any[] = [];
      
      // Hadir records
      presensis.forEach(p => {
        reportData.push({
          id: p.id,
          pegawai_name: p.pegawai.name,
          nip: p.pegawai.nip,
          jabatan: p.pegawai.jabatanSekolah?.name,
          date: moment(p.presensi_date).format('YYYY-MM-DD'),
          check_in_time: p.check_in_time ? moment(p.check_in_time).format('HH:mm') : null,
          check_out_time: p.check_out_time ? moment(p.check_out_time).format('HH:mm') : null,
          status: 'Hadir'
        });
      });

      // Permit records
      permits.forEach(p => {
         reportData.push({
           pegawai_name: p.pegawai.name,
           nip: p.pegawai.nip,
           jabatan: p.pegawai.jabatanSekolah?.name,
           date: `${moment(p.start_permit_date).format('YYYY-MM-DD')} s/d ${moment(p.end_permit_date).format('YYYY-MM-DD')}`,
           status: p.type.charAt(0).toUpperCase() + p.type.slice(1).replace('_', ' ')
         });
      });

      const summary = {
        hadir: presensis.length,
        izin: permits.filter(p => p.type === 'izin').length,
        sakit: permits.filter(p => p.type === 'sakit').length,
        dinas_luar: permits.filter(p => p.type === 'dinas_luar').length,
        alpha: 0 // Alpha calculation needs daily mapping
      };

      return {
        data: {
          summary: plainToInstance(SummaryLaporanPresensiEntity, summary),
          list: plainToInstance(LaporanPresensiEntity, reportData)
        }
      };
    } catch (error) {
      console.error(error);
      throw new InternalServerErrorException('Gagal mengambil laporan presensi');
    }
  }

  async getEmployees(sekolah_id: number) {
    try {
      const data = await this.prisma.pegawai.findMany({
        where: { sekolah_id },
        orderBy: { name: 'asc' }
      });
      return { data };
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil data pegawai');
    }
  }
}
