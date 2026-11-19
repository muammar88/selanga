import { BadRequestException, Injectable } from '@nestjs/common';
import {
  formatPpdbDatabaseDate,
  formatPpdbWibDate,
} from 'src/common/ppdb/ppdb-calendar-date';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class PpdbRegistrationWindowService {
  constructor(private readonly prisma: PrismaService) {}

  async assertOpen(sekolahId: number, ppdbId: number) {
    const ppdb = await this.prisma.ppdb.findFirst({
      where: {
        id: ppdbId,
        sekolah_id: sekolahId,
      },
      select: {
        id: true,
        sekolah_id: true,
        active: true,
        start_date: true,
        end_date: true,
      },
    });

    if (!ppdb) {
      throw new BadRequestException(
        'Periode PPDB tidak aktif atau bukan milik sekolah ini.',
      );
    }

    if (!ppdb.active) {
      throw new BadRequestException('Periode PPDB tidak aktif.');
    }

    const startDate = formatPpdbDatabaseDate(ppdb.start_date);
    const endDate = formatPpdbDatabaseDate(ppdb.end_date);
    const today = formatPpdbWibDate(this.now());

    if (!startDate || !endDate || !today || startDate > endDate) {
      throw new BadRequestException('Jadwal pendaftaran PPDB tidak valid.');
    }

    if (today < startDate) {
      throw new BadRequestException('Pendaftaran PPDB belum dibuka.');
    }

    if (today > endDate) {
      throw new BadRequestException('Pendaftaran PPDB sudah ditutup.');
    }

    return {
      id: ppdb.id,
      sekolah_id: ppdb.sekolah_id,
    };
  }

  protected now(): Date {
    return new Date();
  }
}
