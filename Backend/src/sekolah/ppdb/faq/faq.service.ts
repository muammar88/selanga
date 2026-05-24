import { Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { SekolahService } from '../../sekolah.service';
import { CreateFaqDto } from './dto/create-faq.dto';
import { UpdateFaqDto } from './dto/update-faq.dto';

@Injectable()
export class PpdbFaqService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sekolahService: SekolahService,
  ) {}

  async findAll(uuid: string) {
    const sekolah_id = await this.sekolahService.getSekolahId(uuid);
    return this.prisma.ppdbFaq.findMany({
      where: { sekolah_id },
      orderBy: { created_at: 'asc' },
    });
  }

  async create(uuid: string, dto: CreateFaqDto) {
    const sekolah_id = await this.sekolahService.getSekolahId(uuid);
    try {
      const faq = await this.prisma.ppdbFaq.create({
        data: {
          sekolah_id,
          question: dto.question,
          answer: dto.answer,
          is_open: dto.is_open ?? false,
        },
      });
      return { success: true, data: faq };
    } catch (error) {
      console.error(error);
      throw new InternalServerErrorException('Gagal menambahkan FAQ');
    }
  }

  async update(uuid: string, id: number, dto: UpdateFaqDto) {
    const sekolah_id = await this.sekolahService.getSekolahId(uuid);
    const existing = await this.prisma.ppdbFaq.findFirst({
      where: { id, sekolah_id },
    });

    if (!existing) {
      throw new NotFoundException('FAQ tidak ditemukan');
    }

    try {
      const faq = await this.prisma.ppdbFaq.update({
        where: { id },
        data: {
          ...(dto.question && { question: dto.question }),
          ...(dto.answer && { answer: dto.answer }),
          ...(dto.is_open !== undefined && { is_open: dto.is_open }),
        },
      });
      return { success: true, data: faq };
    } catch (error) {
      console.error(error);
      throw new InternalServerErrorException('Gagal memperbarui FAQ');
    }
  }

  async remove(uuid: string, id: number) {
    const sekolah_id = await this.sekolahService.getSekolahId(uuid);
    const existing = await this.prisma.ppdbFaq.findFirst({
      where: { id, sekolah_id },
    });

    if (!existing) {
      throw new NotFoundException('FAQ tidak ditemukan');
    }

    try {
      await this.prisma.ppdbFaq.delete({
        where: { id },
      });
      return { success: true, message: 'FAQ berhasil dihapus' };
    } catch (error) {
      console.error(error);
      throw new InternalServerErrorException('Gagal menghapus FAQ');
    }
  }
}
