import { Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateAbsensiSiswaDto } from './dto/create-absensi_siswa.dto';
import { UpdateAbsensiSiswaDto } from './dto/update-absensi_siswa.dto';

@Injectable()
export class AbsensiSiswaService {
  constructor(private prisma: PrismaService) {}

  async findAll(uuid: string, search?: string, page: number = 1, limit: number = 10) {
    try {
      const skip = (page - 1) * limit;

      const where: any = {
        sekolah: { uuid },
      };

      if (search) {
        where.siswa = {
          name: { contains: search, mode: 'insensitive' },
        };
      }

      const [list, total] = await Promise.all([
        this.prisma.presensiSiswa.findMany({
          where,
          include: {
            siswa: true,
            subjectSchedule: {
              include: {
                subject: true,
                pegawai: true,
              },
            },
          },
          orderBy: { presensi_date: 'desc' },
          skip,
          take: Number(limit),
        }),
        this.prisma.presensiSiswa.count({ where }),
      ]);

      return { data: { list, total } };
    } catch (error) {
      console.error(error);
      throw new InternalServerErrorException('Gagal mengambil data absensi siswa');
    }
  }

  async findOne(id: number) {
    try {
      return await this.prisma.presensiSiswa.findUnique({
        where: { id },
      });
    } catch (error) {
      console.error(error);
      throw new InternalServerErrorException('Gagal mengambil data absensi siswa');
    }
  }

  async create(uuid: string, createDto: CreateAbsensiSiswaDto) {
    try {
      const sekolah = await this.prisma.sekolah.findUnique({ where: { uuid } });
      if (!sekolah) throw new NotFoundException('Sekolah tidak ditemukan');

      return await this.prisma.presensiSiswa.create({
        data: {
          ...createDto,
          sekolah_id: sekolah.id,
          presensi_date: new Date(createDto.presensi_date),
        },
      });
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      console.error(error);
      throw new InternalServerErrorException('Gagal membuat absensi siswa');
    }
  }

  async remove(id: number) {
    try {
      return await this.prisma.presensiSiswa.delete({ where: { id } });
    } catch (error) {
      console.error(error);
      throw new InternalServerErrorException('Gagal menghapus absensi siswa');
    }
  }
}
