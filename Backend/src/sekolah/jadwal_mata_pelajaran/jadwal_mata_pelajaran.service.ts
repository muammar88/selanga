import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { PrismaService } from 'src/prisma/prisma.service';
import { SubjectScheduleEntity } from './entities/subject-schedule-findAll.entity';

import moment from 'moment';
import 'moment/locale/id';

@Injectable()
export class JadwalMataPelajaranService {
  constructor(private prisma: PrismaService) {}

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

  async findAll(
    uuid: string,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ) {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.SubjectScheduleWhereInput = {
        sekolah: {
          uuid,
        },
        ...(search
          ? {
              OR: [
                {
                  subject: {
                    name: {
                      contains: search,
                      mode: 'insensitive',
                    },
                  },
                },
                {
                  kelas: {
                    name: {
                      contains: search,
                      mode: 'insensitive',
                    },
                  },
                },
              ],
            }
          : {}),
      };

      const [subjectsSchedules, total] = await Promise.all([
        this.prisma.subjectSchedule.findMany({
          where,
          orderBy: { created_at: 'asc' },
          skip,
          take: Number(limit),
          include: {
            sekolah: true,
            subject: true,
            pegawai: true,
            kelas: {
              include: {
                _count: {
                  select: {
                    siswa: true,
                  },
                },
              },
            },
            room: true,
          },
        }),
        this.prisma.subjectSchedule.count({ where }),
      ]);

      return {
        message: 'Success',
        data: {
          list: plainToInstance(
            SubjectScheduleEntity,
            subjectsSchedules.map((subjectsSchedule) => ({
              ...subjectsSchedule,
              jumlah_siswa: subjectsSchedule.kelas?._count?.siswa || 0,
              updated_at: subjectsSchedule.updated_at
                ? moment(subjectsSchedule.updated_at).format(
                    'DD MMMM YYYY HH:mm',
                  )
                : null,
            })),
          ),
          total,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal mengambil data jadwal mata pelajaran',
      );
    }
  }

  async remove(uuid: string, id: number) {
    const sekolah_id = await this.getSekolahId(uuid);

    // Verify the subject belongs to this sekolah
    const existing = await this.prisma.subjectSchedule.findFirst({
      where: { id, sekolah_id },
    });

    if (!existing) {
      throw new NotFoundException(
        `Jadwal mata pelajaran dengan ID ${id} tidak ditemukan`,
      );
    }

    try {
      await this.prisma.subjectSchedule.delete({
        where: { id },
      });

      return {
        message: 'Jadwal mata pelajaran berhasil dihapus',
      };
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal menghapus jadwal mata pelajaran',
      );
    }
  }
}
