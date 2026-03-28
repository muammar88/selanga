import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class SekolahService {
  constructor(private prisma: PrismaService) {}

  async findOneByUUID(uuid: string) {
    try {
      const sekolah = await this.prisma.sekolah.findUnique({
        where: { uuid },
      });

      if (!sekolah) {
        throw new NotFoundException(
          `Sekolah dengan UUID ${uuid} tidak ditemukan`,
        );
      }

      return sekolah;
    } catch (error) {
      if (error instanceof NotFoundException) throw error;

      throw new InternalServerErrorException('Gagal mengambil detail sekolah');
    }
  }
}
