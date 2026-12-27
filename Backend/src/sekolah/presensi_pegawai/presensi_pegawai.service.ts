import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import moment from 'moment';
import {
  ATTENDANCE_EVALUATION_LABELS,
  DEFAULT_SCHOOL_TIMEZONE,
  formatSchoolTime,
  getSchoolDateString,
  isSupportedSchoolTimezone,
} from '../common/time/school-timezone';
import { PresensiService } from '../presensi/presensi.service';
import { CreatePresensiPegawaiDto } from '../presensi/dto/create-presensi-pegawai.dto';
moment.locale('id');

@Injectable()
export class PresensiPegawaiService {
  constructor(
    private prisma: PrismaService,
    private presensiService: PresensiService,
  ) {}

  async getSchoolClock(sekolahId: number, now = new Date()) {
    const sekolah = await this.prisma.sekolah.findUnique({
      where: { id: sekolahId },
      select: { timezone: true },
    });
    if (!sekolah) throw new NotFoundException('Sekolah tidak ditemukan');
    if (!isSupportedSchoolTimezone(sekolah.timezone)) {
      throw new BadRequestException('Zona waktu sekolah tidak valid');
    }

    return {
      timezone: sekolah.timezone,
      date: getSchoolDateString(now, sekolah.timezone),
      time: formatSchoolTime(now, sekolah.timezone),
      instant: now.toISOString(),
    };
  }

  async getPresensiHistory(pegawaiId: number, sekolahId: number) {
    const [presensis, permits, sekolah] = await Promise.all([
      this.prisma.presensi.findMany({
        where: { pegawai_id: pegawaiId, sekolah_id: sekolahId },
        orderBy: { presensi_date: 'desc' },
      }),
      this.prisma.permit.findMany({
        where: { pegawai_id: pegawaiId, sekolah_id: sekolahId },
        orderBy: { start_permit_date: 'desc' },
      }),
      this.prisma.sekolah.findUnique({
        where: { id: sekolahId },
        select: { timezone: true },
      }),
    ]);

    const history: any[] = [];

    presensis.forEach((p) => {
      const timezone =
        p.evaluation_timezone_snapshot &&
        isSupportedSchoolTimezone(p.evaluation_timezone_snapshot)
          ? p.evaluation_timezone_snapshot
          : sekolah?.timezone && isSupportedSchoolTimezone(sekolah.timezone)
            ? sekolah.timezone
            : DEFAULT_SCHOOL_TIMEZONE;

      history.push({
        tipe: 'presensi',
        date: p.presensi_date,
        tgl: moment.utc(p.presensi_date).format('DD MMMM YYYY'),
        label: 'Presensi Kerja',
        checkIn: p.check_in_time
          ? formatSchoolTime(p.check_in_time, timezone)
          : '--:--',
        checkOut: p.check_out_time
          ? formatSchoolTime(p.check_out_time, timezone)
          : '--:--',
        status: p.check_in_time ? 'Hadir' : 'Tanpa Keterangan',
        attendance_evaluation: p.attendance_evaluation,
        evaluation_label: ATTENDANCE_EVALUATION_LABELS[p.attendance_evaluation],
        evaluation_reason: p.evaluation_reason,
        keterangan: p.check_in_latitude
          ? `Latitude: ${p.check_in_latitude}, Longitude: ${p.check_in_longitude}`
          : '-',
      });
    });

    permits.forEach((pem) => {
      // Generate daily history entries for permit date range
      let current = moment.utc(pem.start_permit_date);
      const end = moment.utc(pem.end_permit_date);

      while (current.isSameOrBefore(end)) {
        history.push({
          tipe: 'permit',
          date: current.toDate(),
          tgl: current.format('DD MMMM YYYY'),
          label: `Izin / Sakit`,
          checkIn: '--:--',
          checkOut: '--:--',
          status: pem.type === 'sakit' ? 'Sakit' : 'Izin',
          keterangan: `Pengajuan ${pem.type.toUpperCase()} dari ${moment.utc(pem.start_permit_date).format('DD MMM')} sampai ${moment.utc(pem.end_permit_date).format('DD MMM YYYY')}`,
        });
        current.add(1, 'day');
      }
    });

    // Sort history by date descending
    history.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );

    return history;
  }

  async create(
    sekolahId: number,
    pegawaiId: number,
    data: CreatePresensiPegawaiDto,
  ) {
    return this.presensiService.createForPegawai(sekolahId, pegawaiId, data);
  }
}
