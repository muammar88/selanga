import { Controller, Get, Param } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { SekolahService } from '../sekolah.service';

@Controller('sekolah/:uuid/public/ppdb')
export class PpdbPublicController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sekolahService: SekolahService,
  ) {}

  @Get('landing')
  async getLandingData(@Param('uuid') uuid: string) {
    const sekolah_id = await this.sekolahService.getSekolahId(uuid);

    // Get active PPDBs for this school
    const activePpdbCount = await this.prisma.ppdb.count({
      where: {
        sekolah_id,
        active: true,
      },
    });

    if (activePpdbCount === 0) {
      return {
        success: false,
        message: 'Tidak ada PPDB yang aktif.',
        data: null,
      };
    }

    if (activePpdbCount > 1) {
      return {
        success: false,
        message: 'Terdapat lebih dari satu PPDB yang aktif.',
        data: null,
      };
    }

    const activePpdb = await this.prisma.ppdb.findFirst({
      where: {
        sekolah_id,
        active: true,
      },
      include: {
        ppdbJalur: {
          include: {
            syarat: true,
            jadwal: true,
          },
        },
        ppdbSyarat: true,
        ppdbAlur: {
          orderBy: { num: 'asc' },
        },
        ppdbJadwal: true,
      },
    });

    const faq = await this.prisma.ppdbFaq.findMany({
      where: { sekolah_id },
    });

    return {
      success: true,
      data: {
        ppdb: activePpdb,
        faq: faq,
      },
    };
  }
}
