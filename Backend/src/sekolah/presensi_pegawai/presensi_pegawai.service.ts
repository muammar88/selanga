import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import moment from 'moment';
moment.locale('id');

@Injectable()
export class PresensiPegawaiService {
  constructor(private prisma: PrismaService) {}

  async getPresensiHistory(pegawaiId: number, sekolahId: number) {
    const [presensis, permits] = await Promise.all([
      this.prisma.presensi.findMany({
        where: { pegawai_id: pegawaiId, sekolah_id: sekolahId },
        orderBy: { presensi_date: 'desc' },
      }),
      this.prisma.permit.findMany({
        where: { pegawai_id: pegawaiId, sekolah_id: sekolahId },
        orderBy: { start_permit_date: 'desc' },
      }),
    ]);

    const history: any[] = [];

    presensis.forEach((p) => {
      history.push({
        tipe: 'presensi',
        date: p.presensi_date,
        tgl: moment(p.presensi_date).format('DD MMMM YYYY'),
        label: 'Presensi Kerja',
        checkIn: p.check_in_time ? moment(p.check_in_time).format('HH:mm') : '--:--',
        checkOut: p.check_out_time ? moment(p.check_out_time).format('HH:mm') : '--:--',
        status: 'Hadir',
        keterangan: p.check_in_latitude ? `Latitude: ${p.check_in_latitude}, Longitude: ${p.check_in_longitude}` : '-',
      });
    });

    permits.forEach((pem) => {
      // Generate daily history entries for permit date range
      let current = moment(pem.start_permit_date);
      const end = moment(pem.end_permit_date);

      while (current.isSameOrBefore(end)) {
        history.push({
          tipe: 'permit',
          date: current.toDate(),
          tgl: current.format('DD MMMM YYYY'),
          label: `Izin / Sakit`,
          checkIn: '--:--',
          checkOut: '--:--',
          status: pem.type === 'sakit' ? 'Sakit' : 'Izin',
          keterangan: `Pengajuan ${pem.type.toUpperCase()} dari ${moment(pem.start_permit_date).format('DD MMM')} sampai ${moment(pem.end_permit_date).format('DD MMM YYYY')}`,
        });
        current.add(1, 'day');
      }
    });

    // Sort history by date descending
    history.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return history;
  }

  async create(sekolah_id: number, data: any) {
    try {
      const checkIn = new Date(`${data.date_presensi}T${data.check_in_time}:00`);
      const checkOut = new Date(`${data.date_presensi}T${data.check_out_time}:00`);

      await this.prisma.presensi.create({
        data: {
          sekolah_id,
          pegawai_id: data.pegawai_id,
          presensi_date: new Date(data.date_presensi),
          check_in_time: checkIn,
          check_out_time: checkOut,
        },
      });
      return { error: null, message: 'Success' };
    } catch (error) {
      throw error;
    }
  }
}
