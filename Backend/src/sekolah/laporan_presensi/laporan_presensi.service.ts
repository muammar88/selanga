import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { FilterLaporanPresensiDto } from './dto/filter-laporan-presensi.dto';
import { plainToInstance } from 'class-transformer';
import {
  LaporanPresensiEntity,
  SummaryLaporanPresensiEntity,
} from './entities/laporan-presensi.entity';
import moment from 'moment';
import { toPegawaiPhotoUrl } from '../pegawai/pegawai-photo';
import {
  ATTENDANCE_EVALUATION_LABELS,
  DEFAULT_SCHOOL_TIMEZONE,
  formatSchoolTime,
  isSupportedSchoolTimezone,
  toSchoolDateOnly,
} from '../common/time/school-timezone';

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
      try {
        if (date_start) dateFilter.gte = toSchoolDateOnly(date_start);
        if (date_end) dateFilter.lte = toSchoolDateOnly(date_end);
      } catch {
        throw new BadRequestException('Filter tanggal presensi tidak valid');
      }

      if (Object.keys(dateFilter).length > 0) {
        where.presensi_date = dateFilter;
      }

      const permitWhere: any = { sekolah_id };
      if (pegawai_id) {
        permitWhere.pegawai_id = Number(pegawai_id);
      }

      const [presensis, permits, sekolah] = await Promise.all([
        this.prisma.presensi.findMany({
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
        }),
        this.prisma.permit.findMany({
          where: {
            ...permitWhere,
            ...(dateFilter.gte
              ? { end_permit_date: { gte: dateFilter.gte } }
              : {}),
            ...(dateFilter.lte
              ? { start_permit_date: { lte: dateFilter.lte } }
              : {}),
          },
          include: {
            pegawai: {
              include: {
                jabatanSekolah: true,
              },
            },
          },
        }),
        this.prisma.sekolah.findUnique({
          where: { id: sekolah_id },
          select: { timezone: true },
        }),
      ]);

      const reportData: any[] = [];

      presensis.forEach((p) => {
        const timezone =
          p.evaluation_timezone_snapshot &&
          isSupportedSchoolTimezone(p.evaluation_timezone_snapshot)
            ? p.evaluation_timezone_snapshot
            : sekolah?.timezone && isSupportedSchoolTimezone(sekolah.timezone)
              ? sekolah.timezone
              : DEFAULT_SCHOOL_TIMEZONE;

        reportData.push({
          id: p.id,
          pegawai_name: p.pegawai.name,
          nip: p.pegawai.nip,
          pegawai_photo: toPegawaiPhotoUrl(sekolah_id, p.pegawai.photo),
          jabatan: p.pegawai.jabatanSekolah?.name,
          date: moment.utc(p.presensi_date).format('YYYY-MM-DD'),
          check_in_time: p.check_in_time
            ? formatSchoolTime(p.check_in_time, timezone)
            : null,
          check_out_time: p.check_out_time
            ? formatSchoolTime(p.check_out_time, timezone)
            : null,
          status: p.check_in_time ? 'Hadir' : 'Tanpa Keterangan',
          attendance_evaluation: p.attendance_evaluation,
          evaluation_label:
            ATTENDANCE_EVALUATION_LABELS[p.attendance_evaluation],
          evaluation_reason: p.evaluation_reason,
        });
      });

      permits.forEach((p) => {
        reportData.push({
          pegawai_name: p.pegawai.name,
          nip: p.pegawai.nip,
          pegawai_photo: toPegawaiPhotoUrl(sekolah_id, p.pegawai.photo),
          jabatan: p.pegawai.jabatanSekolah?.name,
          date: `${moment.utc(p.start_permit_date).format('YYYY-MM-DD')} s/d ${moment.utc(p.end_permit_date).format('YYYY-MM-DD')}`,
          status:
            p.type.charAt(0).toUpperCase() + p.type.slice(1).replace('_', ' '),
        });
      });

      const summary = {
        hadir: presensis.filter((presensi) => presensi.check_in_time != null)
          .length,
        terlambat: presensis.filter(
          (presensi) => presensi.attendance_evaluation === 'LATE',
        ).length,
        izin: permits.filter((p) => p.type === 'izin').length,
        sakit: permits.filter((p) => p.type === 'sakit').length,
        dinas_luar: permits.filter((p) => p.type === 'dinas_luar').length,
        alpha: 0, // Alpha calculation needs daily mapping
      };

      return {
        data: {
          summary: plainToInstance(SummaryLaporanPresensiEntity, summary),
          list: plainToInstance(LaporanPresensiEntity, reportData),
        },
      };
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      console.error(error);
      throw new InternalServerErrorException(
        'Gagal mengambil laporan presensi',
      );
    }
  }

  async getEmployees(sekolah_id: number) {
    try {
      const data = await this.prisma.pegawai.findMany({
        where: { sekolah_id },
        orderBy: { name: 'asc' },
      });
      return { data };
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil data pegawai');
    }
  }
}
