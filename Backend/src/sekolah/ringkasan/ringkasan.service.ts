import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import moment from 'moment';
import 'moment/locale/id';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  HistoryPegawaiAbsensiTodayEntity,
  Ringkasan,
} from './entities/ringkasan.entity';

moment.locale('id');

@Injectable()
export class RingkasanService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllHistoryPegawaiAbsensiToday(
    sekolah_id: number,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{
    data: { list: HistoryPegawaiAbsensiTodayEntity[]; total: number };
  }> {
    const skip = (page - 1) * limit;
    const today = new Date(moment().format('YYYY-MM-DD'));

    const where: Prisma.PegawaiWhereInput = {
      sekolah_id,
      status_aktif: 'aktif',
      ...(search
        ? {
            OR: [
              {
                name: {
                  contains: search,
                  mode: 'insensitive' as const,
                },
              },
              {
                nip: {
                  contains: search,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
    };

    const [pegawaiAbsensiToday, total] = await Promise.all([
      this.prisma.pegawai.findMany({
        where,
        orderBy: { created_at: 'asc' },
        skip,
        take: Number(limit),
        include: {
          jabatanSekolah: true,
          permit: {
            where: {
              start_permit_date: { lte: today },
              end_permit_date: { gte: today },
            },
            take: 1,
          },
          presensi: {
            where: {
              presensi_date: today,
            },
            take: 1,
          },
        },
      }),
      this.prisma.pegawai.count({ where }),
    ]);

    const items = pegawaiAbsensiToday.map((item) => {
      let status_presensi = 'Belum Absensi';
      if (item.presensi.length > 0) {
        status_presensi = 'Hadir';
      } else if (item.permit.length > 0) {
        status_presensi = 'Izin';
      }

      return {
        ...item,
        status_presensi,
        jabatan: item.jabatanSekolah?.name || null,
        status_izin: item.permit.length > 0 ? item.permit[0].type : null,
      };
    });

    return {
      data: {
        list: plainToInstance(HistoryPegawaiAbsensiTodayEntity, items),
        total,
      },
    };
  }

  async getSummaryStats(sekolah_id: number): Promise<{ data: Ringkasan }> {
    const today = new Date(moment().format('YYYY-MM-DD'));

    const [
      totalPegawai,
      totalPegawaiBelumAbsensi,
      totalPegawaiIzin,
      totalSiswa,
      totalSiswaTunggakSpp,
    ] = await Promise.all([
      // Total Pegawai Aktif
      this.prisma.pegawai.count({
        where: { sekolah_id, status_aktif: 'aktif' },
      }),
      // Total Pegawai Belum Absensi (Aktif, tidak ada presensi hari ini, dan tidak sedang izin)
      this.prisma.pegawai.count({
        where: {
          sekolah_id,
          status_aktif: 'aktif',
          presensi: {
            none: {
              presensi_date: today,
            },
          },
          permit: {
            none: {
              start_permit_date: { lte: today },
              end_permit_date: { gte: today },
            },
          },
        },
      }),
      // Total Pegawai Izin (Aktif dan sedang dalam masa izin hari ini)
      this.prisma.pegawai.count({
        where: {
          sekolah_id,
          status_aktif: 'aktif',
          permit: {
            some: {
              start_permit_date: { lte: today },
              end_permit_date: { gte: today },
            },
          },
        },
      }),
      // Total Siswa Aktif
      this.prisma.siswa.count({
        where: { sekolah_id, status: 'aktif' },
      }),
      // Total Siswa Tunggak SPP (Asumsi: ada record SppSiswa yang paid_at nya null)
      this.prisma.siswa.count({
        where: {
          sekolah_id,
          status: 'aktif',
          sppSiswa: {
            some: {
              paid_at: null,
            },
          },
        },
      }),
    ]);

    const result = new Ringkasan();
    result.total_pegawai = totalPegawai;
    result.total_pegawai_belum_absensi = totalPegawaiBelumAbsensi;
    result.total_pegawai_izin = totalPegawaiIzin;
    result.total_siswa = totalSiswa;
    result.total_siswa_nunggak_spp = totalSiswaTunggakSpp;
    result.total_pendaftar_ppdb = 0; // Placeholder

    return {
      data: result,
    };
  }
}
