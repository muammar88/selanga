import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import moment from 'moment';
moment.locale('id');

@Injectable()
export class DashboardPegawaiService {
  constructor(private prisma: PrismaService) {}

  async getDashboardStatsAndActivities(pegawaiId: number, sekolahId: number) {
    const startOfMonth = moment().startOf('month').toDate();
    const endOfMonth = moment().endOf('month').toDate();
    const todayStr = moment().format('YYYY-MM-DD');

    // 1. Fetch total weekly schedules count
    const totalSchedules = await this.prisma.subjectSchedule.count({
      where: { pegawai_id: pegawaiId, sekolah_id: sekolahId },
    });

    // 2. Fetch total check-ins this month
    const totalPresensiBulanIni = await this.prisma.presensi.count({
      where: {
        pegawai_id: pegawaiId,
        sekolah_id: sekolahId,
        presensi_date: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
    });

    // 3. Fetch total permits this month
    const totalPermitsBulanIni = await this.prisma.permit.count({
      where: {
        pegawai_id: pegawaiId,
        sekolah_id: sekolahId,
        start_permit_date: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
    });

    // 4. Fetch today's check-in status
    const todayPresensi = await this.prisma.presensi.findFirst({
      where: {
        pegawai_id: pegawaiId,
        sekolah_id: sekolahId,
        presensi_date: new Date(todayStr),
      },
    });

    let statusKehadiranHariIni = 'Belum Presensi';
    if (todayPresensi) {
      if (todayPresensi.check_in_time && todayPresensi.check_out_time) {
        statusKehadiranHariIni = 'Presensi Lengkap';
      } else if (todayPresensi.check_in_time) {
        statusKehadiranHariIni = 'Sudah Masuk';
      }
    } else {
      // Check if today has an approved permit
      const todayPermit = await this.prisma.permit.findFirst({
        where: {
          pegawai_id: pegawaiId,
          sekolah_id: sekolahId,
          start_permit_date: { lte: new Date(todayStr) },
          end_permit_date: { gte: new Date(todayStr) },
        },
      });
      if (todayPermit) {
        statusKehadiranHariIni = todayPermit.type === 'sakit' ? 'Sakit' : 'Izin';
      }
    }

    // 5. Fetch recent activities (Check-ins and Permits)
    const [presensis, permits] = await Promise.all([
      this.prisma.presensi.findMany({
        where: { pegawai_id: pegawaiId, sekolah_id: sekolahId },
        orderBy: { presensi_date: 'desc' },
        take: 10,
      }),
      this.prisma.permit.findMany({
        where: { pegawai_id: pegawaiId, sekolah_id: sekolahId },
        orderBy: { start_permit_date: 'desc' },
        take: 10,
      }),
    ]);

    const activities: any[] = [];

    presensis.forEach((p) => {
      if (p.check_in_time) {
        activities.push({
          tipe: 'presensi',
          date: p.check_in_time,
          tgl: moment(p.presensi_date).format('DD MMMM YYYY'),
          label: 'Presensi Masuk',
          waktu: moment(p.check_in_time).format('HH:mm'),
          status: 'Hadir',
        });
      }
      if (p.check_out_time) {
        activities.push({
          tipe: 'presensi',
          date: p.check_out_time,
          tgl: moment(p.presensi_date).format('DD MMMM YYYY'),
          label: 'Presensi Keluar',
          waktu: moment(p.check_out_time).format('HH:mm'),
          status: 'Hadir',
        });
      }
    });

    permits.forEach((pem) => {
      activities.push({
        tipe: 'permit',
        date: pem.created_at,
        tgl: moment(pem.start_permit_date).format('DD MMMM YYYY'),
        label: `Pengajuan ${pem.type.charAt(0).toUpperCase() + pem.type.slice(1)}`,
        waktu: moment(pem.created_at).format('HH:mm'),
        status: pem.type === 'sakit' ? 'Sakit' : 'Izin',
      });
    });

    // Sort chronologically desc
    activities.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return {
      stats: {
        sesiMengajar: totalSchedules,
        presensiBulanIni: totalPresensiBulanIni,
        izinBulanIni: totalPermitsBulanIni,
        kehadiranHariIni: statusKehadiranHariIni,
      },
      recentActivities: activities.slice(0, 5),
    };
  }
}
