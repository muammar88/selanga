import {
  Injectable,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateMataPelajaranDto } from './dto/create-mata-pelajaran.dto';
import { UpdateMataPelajaranDto } from './dto/update-mata-pelajaran.dto';

@Injectable()
export class MataPelajaranService {
  constructor(private prisma: PrismaService) {}

  /**
   * Resolve sekolah_id from the JWT uuid
   */
  private async getSekolahId(uuid: string): Promise<number> {
    const sekolah = await this.prisma.sekolah.findUnique({
      where: { uuid },
      select: { id: true },
    });

    if (!sekolah) {
      throw new NotFoundException('Sekolah tidak ditemukan');
    }

    return sekolah.id;
  }

  async create(uuid: string, dto: CreateMataPelajaranDto) {
    const sekolah_id = await this.getSekolahId(uuid);

    try {
      const subject = await this.prisma.subject.create({
        data: {
          sekolah_id,
          name: dto.name,
        },
      });

      return {
        message: 'Mata pelajaran berhasil ditambahkan',
        data: subject,
      };
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal menambahkan mata pelajaran',
      );
    }
  }

  async findAll(uuid: string) {
    const sekolah_id = await this.getSekolahId(uuid);

    try {
      const subjects = await this.prisma.subject.findMany({
        where: { sekolah_id },
        orderBy: { name: 'asc' },
      });

      return {
        message: 'Success',
        data: subjects,
      };
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal mengambil data mata pelajaran',
      );
    }
  }

  async findOne(uuid: string, id: number) {
    const sekolah_id = await this.getSekolahId(uuid);

    const subject = await this.prisma.subject.findFirst({
      where: { id, sekolah_id },
    });

    if (!subject) {
      throw new NotFoundException(
        `Mata pelajaran dengan ID ${id} tidak ditemukan`,
      );
    }

    return {
      message: 'Success',
      data: subject,
    };
  }

  async update(uuid: string, id: number, dto: UpdateMataPelajaranDto) {
    const sekolah_id = await this.getSekolahId(uuid);

    // Verify the subject belongs to this sekolah
    const existing = await this.prisma.subject.findFirst({
      where: { id, sekolah_id },
    });

    if (!existing) {
      throw new NotFoundException(
        `Mata pelajaran dengan ID ${id} tidak ditemukan`,
      );
    }

    try {
      const subject = await this.prisma.subject.update({
        where: { id },
        data: {
          name: dto.name,
        },
      });

      return {
        message: 'Mata pelajaran berhasil diperbarui',
        data: subject,
      };
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal memperbarui mata pelajaran',
      );
    }
  }

  async remove(uuid: string, id: number) {
    const sekolah_id = await this.getSekolahId(uuid);

    // Verify the subject belongs to this sekolah
    const existing = await this.prisma.subject.findFirst({
      where: { id, sekolah_id },
    });

    if (!existing) {
      throw new NotFoundException(
        `Mata pelajaran dengan ID ${id} tidak ditemukan`,
      );
    }

    try {
      await this.prisma.subject.delete({
        where: { id },
      });

      return {
        message: 'Mata pelajaran berhasil dihapus',
      };
    } catch (error) {
      throw new InternalServerErrorException('Gagal menghapus mata pelajaran');
    }
  }
}
