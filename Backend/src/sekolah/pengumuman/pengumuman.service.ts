import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, StatusPengumuman } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreatePengumumanDto } from './dto/create-pengumuman.dto';
import { UpdatePengumumanDto } from './dto/update-pengumuman.dto';

@Injectable()
export class PengumumanService {
  constructor(private prisma: PrismaService) {}

  async findAll(
    sekolah_id: number,
    search?: string,
    status?: StatusPengumuman,
    page: number = 1,
    limit: number = 10,
  ) {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.PengumumanWhereInput = {
        sekolah_id,
        ...(status ? { status } : {}),
        ...(search
          ? {
              OR: [
                { title: { contains: search, mode: 'insensitive' } },
                { content: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      };

      const [data, total] = await Promise.all([
        this.prisma.pengumuman.findMany({
          where,
          orderBy: { created_at: 'desc' },
          skip,
          take: Number(limit),
        }),
        this.prisma.pengumuman.count({ where }),
      ]);

      return { data: { list: data, total } };
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil data pengumuman');
    }
  }

  async create(sekolah_id: number, dto: CreatePengumumanDto) {
    try {
      const slug = dto.slug || this.generateSlug(dto.title);
      return await this.prisma.pengumuman.create({
        data: {
          icon: dto.icon,
          title: dto.title,
          slug,
          content: dto.content,
          date_label: dto.date_label,
          status: dto.status ?? StatusPengumuman.DRAFT,
          expiry_at: dto.expiry_at ? new Date(dto.expiry_at) : null,
          sekolah_id,
        },
      });
    } catch (error) {
      throw new InternalServerErrorException('Gagal membuat pengumuman');
    }
  }

  async update(id: number, sekolah_id: number, dto: UpdatePengumumanDto) {
    try {
      const existing = await this.prisma.pengumuman.findFirst({
        where: { id, sekolah_id },
      });
      if (!existing) throw new NotFoundException('Pengumuman tidak ditemukan');

      const slug = dto.slug || (dto.title ? this.generateSlug(dto.title) : existing.slug);
      return await this.prisma.pengumuman.update({
        where: { id },
        data: {
          ...dto,
          slug,
          expiry_at: dto.expiry_at
            ? new Date(dto.expiry_at)
            : dto.expiry_at === null
              ? null
              : existing.expiry_at,
        },
      });
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal memperbarui pengumuman');
    }
  }

  async remove(id: number, sekolah_id: number) {
    try {
      const existing = await this.prisma.pengumuman.findFirst({
        where: { id, sekolah_id },
      });
      if (!existing) throw new NotFoundException('Pengumuman tidak ditemukan');
      return await this.prisma.pengumuman.delete({ where: { id } });
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal menghapus pengumuman');
    }
  }

  async publish(id: number, sekolah_id: number) {
    try {
      const existing = await this.prisma.pengumuman.findFirst({
        where: { id, sekolah_id },
      });
      if (!existing) throw new NotFoundException('Pengumuman tidak ditemukan');
      return await this.prisma.pengumuman.update({
        where: { id },
        data: { status: StatusPengumuman.PUBLISHED },
      });
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal mempublish pengumuman');
    }
  }

  async archive(id: number, sekolah_id: number) {
    try {
      const existing = await this.prisma.pengumuman.findFirst({
        where: { id, sekolah_id },
      });
      if (!existing) throw new NotFoundException('Pengumuman tidak ditemukan');
      return await this.prisma.pengumuman.update({
        where: { id },
        data: { status: StatusPengumuman.ARCHIVED },
      });
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal mengarsipkan pengumuman');
    }
  }
  private generateSlug(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
}
