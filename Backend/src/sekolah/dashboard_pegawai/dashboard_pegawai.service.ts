import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import moment from 'moment';
import { resolveCurrentAcademicYear } from '../common/time/academic-year';
import {
  ATTENDANCE_EVALUATION_LABELS,
  formatSchoolTime,
  getSchoolDateString,
  isSupportedSchoolTimezone,
  toSchoolDateOnly,
} from '../common/time/school-timezone';
moment.locale('id');

@Injectable()
export class DashboardPegawaiService {
  constructor(private prisma: PrismaService) {}

  async getDashboardStatsAndActivities(pegawaiId: number, sekolahId: number) {
    const period = await resolveCurrentAcademicYear(this.prisma, sekolahId);
    const timezone = period.timezone;
    const todayStr = getSchoolDateString(new Date(), timezone);
    const [yearValue, monthValue] = todayStr.split('-').map(Number);
    const startOfMonth = toSchoolDateOnly(
      `${yearValue}-${String(monthValue).padStart(2, '0')}-01`,
    );
    const nextMonth = new Date(Date.UTC(yearValue, monthValue, 1));
    const endOfMonth = new Date(nextMonth.getTime() - 86_400_000);
    const today = toSchoolDateOnly(todayStr);

    // 1. Fetch total weekly schedules count
    const totalSchedules = period.academic_year
      ? await this.prisma.subjectSchedule.count({
          where: {
            pegawai_id: pegawaiId,
            sekolah_id: sekolahId,
            tahun_ajaran_id: period.academic_year.id,
          },
        })
      : 0;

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
        presensi_date: today,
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
          start_permit_date: { lte: today },
          end_permit_date: { gte: today },
        },
      });
      if (todayPermit) {
        statusKehadiranHariIni =
          todayPermit.type === 'sakit' ? 'Sakit' : 'Izin';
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
      const recordTimezone =
        p.evaluation_timezone_snapshot &&
        isSupportedSchoolTimezone(p.evaluation_timezone_snapshot)
          ? p.evaluation_timezone_snapshot
          : timezone;
      const evaluationLabel =
        ATTENDANCE_EVALUATION_LABELS[p.attendance_evaluation];

      if (p.check_in_time) {
        activities.push({
          tipe: 'presensi',
          date: p.check_in_time,
          tgl: moment.utc(p.presensi_date).format('DD MMMM YYYY'),
          label: 'Presensi Masuk',
          waktu: formatSchoolTime(p.check_in_time, recordTimezone),
          status: evaluationLabel,
          attendance_evaluation: p.attendance_evaluation,
          evaluation_reason: p.evaluation_reason,
        });
      }
      if (p.check_out_time) {
        activities.push({
          tipe: 'presensi',
          date: p.check_out_time,
          tgl: moment.utc(p.presensi_date).format('DD MMMM YYYY'),
          label: 'Presensi Keluar',
          waktu: formatSchoolTime(p.check_out_time, recordTimezone),
          status: evaluationLabel,
          attendance_evaluation: p.attendance_evaluation,
          evaluation_reason: p.evaluation_reason,
        });
      }
    });

    permits.forEach((pem) => {
      activities.push({
        tipe: 'permit',
        date: pem.created_at,
        tgl: moment.utc(pem.start_permit_date).format('DD MMMM YYYY'),
        label: `Pengajuan ${pem.type.charAt(0).toUpperCase() + pem.type.slice(1)}`,
        waktu: formatSchoolTime(pem.created_at, timezone),
        status: pem.type === 'sakit' ? 'Sakit' : 'Izin',
      });
    });

    // Sort chronologically desc
    activities.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );

    return {
      stats: {
        sesiMengajar: totalSchedules,
        presensiBulanIni: totalPresensiBulanIni,
        izinBulanIni: totalPermitsBulanIni,
        kehadiranHariIni: statusKehadiranHariIni,
        evaluasiKehadiranHariIni: todayPresensi
          ? ATTENDANCE_EVALUATION_LABELS[todayPresensi.attendance_evaluation]
          : null,
      },
      periode: {
        status: period.academic_year ? 'tersedia' : 'tidak_ada_tahun_ajaran',
        tanggal: period.date,
        academic_year: period.academic_year,
      },
      recentActivities: activities.slice(0, 5),
    };
  }
}
