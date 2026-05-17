import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateJadwalMataPelajaranDto } from './dto/create-jadwal-mata-pelajaran.dto';
import { UpdateJadwalMataPelajaranDto } from './dto/update-jadwal-mata-pelajaran.dto';
import { SubjectScheduleEntity } from './entities/subject-schedule-findAll.entity';

import moment from 'moment';
moment.locale('id');

@Injectable()
export class JadwalMataPelajaranService {
  constructor(private prisma: PrismaService) {}

  private transformEntity(subjectSchedule: any) {
    return plainToInstance(SubjectScheduleEntity, {
      ...subjectSchedule,
      jumlah_siswa: subjectSchedule.kelas?._count?.siswa || 0,
      updated_at: subjectSchedule.updated_at
        ? moment(subjectSchedule.updated_at).format('DD MMMM YYYY HH:mm')
        : null,
    });
  }

  async findAll(
    sekolah_id: number,
    search?: string,
    page: number = 1,
    limit: number = 10,
    pegawai_id?: number,
  ) {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.SubjectScheduleWhereInput = {
        sekolah_id,
        ...(pegawai_id ? { pegawai_id } : {}),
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
          list: subjectsSchedules.map((s) => this.transformEntity(s)),
          total,
        },
      };
    } catch {
      throw new InternalServerErrorException(
        'Gagal mengambil data jadwal mata pelajaran',
      );
    }
  }

  async findOne(id: number, sekolah_id: number) {
    const subjectSchedule = await this.prisma.subjectSchedule.findFirst({
      where: { id, sekolah_id },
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
    });

    if (!subjectSchedule) {
      throw new NotFoundException(
        `Jadwal mata pelajaran dengan ID ${id} tidak ditemukan`,
      );
    }

    return {
      message: 'Success',
      data: this.transformEntity(subjectSchedule),
    };
  }

  async create(sekolah_id: number, dto: CreateJadwalMataPelajaranDto) {
    try {
      const subjectSchedule = await this.prisma.subjectSchedule.create({
        data: {
          sekolah_id,
          ...dto,
        },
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
      });

      return {
        message: 'Jadwal mata pelajaran berhasil ditambahkan',
        data: this.transformEntity(subjectSchedule),
      };
    } catch {
      throw new InternalServerErrorException(
        'Gagal menambahkan jadwal mata pelajaran',
      );
    }
  }

  async update(
    id: number,
    sekolah_id: number,
    dto: UpdateJadwalMataPelajaranDto,
  ) {
    // Verify existence
    await this.findOne(id, sekolah_id);

    try {
      const subjectSchedule = await this.prisma.subjectSchedule.update({
        where: { id },
        data: dto,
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
      });

      return {
        message: 'Jadwal mata pelajaran berhasil diperbarui',
        data: this.transformEntity(subjectSchedule),
      };
    } catch {
      throw new InternalServerErrorException(
        'Gagal memperbarui jadwal mata pelajaran',
      );
    }
  }

  async remove(id: number, sekolah_id: number) {
    // Verify existence
    await this.findOne(id, sekolah_id);

    try {
      await this.prisma.subjectSchedule.delete({
        where: { id },
      });

      return {
        message: 'Jadwal mata pelajaran berhasil dihapus',
      };
    } catch {
      throw new InternalServerErrorException(
        'Gagal menghapus jadwal mata pelajaran',
      );
    }
  }
}
