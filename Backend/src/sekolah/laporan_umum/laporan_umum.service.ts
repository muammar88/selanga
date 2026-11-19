import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class LaporanUmumService {
  constructor(private prisma: PrismaService) {}

  async getLaporanUmum(uuid: string, start_date?: string, end_date?: string) {
    const sekolah = await this.prisma.sekolah.findUnique({
      where: { uuid },
    });

    if (!sekolah) {
      throw new NotFoundException('Sekolah tidak ditemukan');
    }

    const sekolah_id = sekolah.id;

    let dateFilterSpp = {};
    let dateFilterAgenda = {};
    let dateFilterPresensi = {};
    let dateFilterLogs = {};

    if (start_date && end_date) {
      const start = new Date(start_date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(end_date);
      end.setHours(23, 59, 59, 999);

      dateFilterSpp = {
        paid_at: {
          gte: start,
          lte: end,
        },
      };

      dateFilterAgenda = {
        start_date: {
          gte: start,
          lte: end,
        },
      };

      dateFilterPresensi = {
        presensi_date: {
          gte: start,
          lte: end,
        },
      };

      dateFilterLogs = {
        created_at: {
          gte: start,
          lte: end,
        },
      };
    }

    // 1. Siswa Data (Total Students)
    const totalSiswa = await this.prisma.siswa.count({
      where: { sekolah_id },
    });

    const activeSiswa = await this.prisma.siswa.count({
      where: { sekolah_id, status: 'aktif' },
    });

    // 2. Attendance
    // Employee Attendance (Presensi)
    const presensiPegawaiTotal = await this.prisma.presensi.count({
      where: { sekolah_id, ...dateFilterPresensi },
    });

    // Student Attendance (PresensiSiswa)
    const presensiSiswa = await this.prisma.presensiSiswa.groupBy({
      by: ['status'],
      where: { sekolah_id, ...dateFilterPresensi },
      _count: {
        id: true,
      },
    });

    // 3. SPP Payment
    const sppPayments = await this.prisma.sppPayment.aggregate({
      where: { sekolah_id, ...dateFilterSpp },
      _sum: {
        amount_paid: true,
        change_amount: true,
      },
      _count: {
        id: true,
      },
    });

    // 4. Agenda
    const totalAgenda = await this.prisma.agenda.count({
      where: { sekolah_id, ...dateFilterAgenda },
    });

    // 5. Logs
    const logsData = await this.prisma.logs.groupBy({
      by: ['action'],
      where: { sekolah_id, ...dateFilterLogs },
      _count: {
        id: true,
      },
    });

    return {
      siswa: {
        total: totalSiswa,
        active: activeSiswa,
      },
      attendance: {
        pegawai_total: presensiPegawaiTotal,
        siswa_summary: presensiSiswa.reduce((acc, curr) => {
          acc[curr.status] = curr._count.id;
          return acc;
        }, {}),
      },
      spp: {
        total_amount:
          (sppPayments._sum.amount_paid || 0) -
          (sppPayments._sum.change_amount || 0),
        total_transactions: sppPayments._count.id || 0,
      },
      agenda: {
        total: totalAgenda,
      },
      logs: {
        summary: logsData.reduce((acc, curr) => {
          acc[curr.action] = curr._count.id;
          return acc;
        }, {}),
        total: logsData.reduce((acc, curr) => acc + curr._count.id, 0),
      },
    };
  }
}
