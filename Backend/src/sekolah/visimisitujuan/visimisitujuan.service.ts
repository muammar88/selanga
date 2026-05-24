import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { UpdateVisiMisiTujuanDto } from './dto/update.dto';

@Injectable()
export class VisimisitujuanService {
  constructor(private prisma: PrismaService) {}

  async findOne(sekolah_id: number): Promise<any> {
    try {
      const sekolah = await this.prisma.sekolah.findUnique({
        where: { id: sekolah_id },
      });

      if (!sekolah) {
        throw new NotFoundException(
          `Sekolah dengan ID ${sekolah_id} tidak ditemukan`,
        );
      }

      const meta = (sekolah.meta as Record<string, any>) || {};
      return meta.visi_misi || { visi: '', misi: '', tujuan: '' };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException(
        'Gagal mengambil data visi misi tujuan',
      );
    }
  }

  async update(
    sekolah_id: number,
    dto: UpdateVisiMisiTujuanDto,
  ): Promise<any> {
    try {
      const sekolah = await this.prisma.sekolah.findUnique({
        where: { id: sekolah_id },
      });

      if (!sekolah) {
        throw new NotFoundException(
          `Sekolah dengan ID ${sekolah_id} tidak ditemukan`,
        );
      }

      const currentMeta = (sekolah.meta as Record<string, any>) || {};
      const currentVisiMisiTujuan = currentMeta.visi_misi || {};

      const updatedMeta = {
        ...currentMeta,
        visi_misi: {
          ...currentVisiMisiTujuan,
          ...(dto.visi !== undefined && { visi: dto.visi }),
          ...(dto.misi !== undefined && { misi: dto.misi }),
          ...(dto.tujuan !== undefined && { tujuan: dto.tujuan }),
        },
      };


      const updated = await this.prisma.sekolah.update({
        where: { id: sekolah_id },
        data: {
          meta: updatedMeta,
        },
      });

      const newMeta = (updated.meta as Record<string, any>) || {};
      return newMeta.visi_misi || {};
    } catch (error) {
      console.error('Error updating visi misi tujuan:', error);
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal memperbarui visi misi tujuan');
    }
  }
}
