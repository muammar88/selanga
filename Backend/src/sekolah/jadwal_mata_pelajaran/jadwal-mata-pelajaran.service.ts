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
import { toPegawaiPhotoUrl } from '../pegawai/pegawai-photo';

import moment from 'moment';
moment.locale('id');

const scheduleRelations = {
  subject: {
    select: {
      name: true,
    },
  },
  pegawai: {
    select: {
      name: true,
      photo: true,
    },
  },
  kelas: {
    select: {
      name: true,
      _count: {
        select: {
          siswa: true,
        },
      },
    },
  },
  room: {
    select: {
      name: true,
    },
  },
} satisfies Prisma.SubjectScheduleInclude;

type SubjectScheduleWithSafeRelations = Prisma.SubjectScheduleGetPayload<{
  include: typeof scheduleRelations;
}>;

@Injectable()
export class JadwalMataPelajaranService {
  constructor(private prisma: PrismaService) {}

  private transformEntity(subjectSchedule: SubjectScheduleWithSafeRelations) {
    return plainToInstance(SubjectScheduleEntity, {
      id: subjectSchedule.id,
      sekolah_id: subjectSchedule.sekolah_id,
      subject_id: subjectSchedule.subject_id,
      pegawai_id: subjectSchedule.pegawai_id,
      kelas_id: subjectSchedule.kelas_id,
      room_id: subjectSchedule.room_id,
      day: subjectSchedule.day,
      start_time: subjectSchedule.start_time,
      end_time: subjectSchedule.end_time,
      created_at: subjectSchedule.created_at,
      jumlah_siswa: subjectSchedule.kelas?._count?.siswa || 0,
      updated_at: subjectSchedule.updated_at
        ? moment(subjectSchedule.updated_at).format('DD MMMM YYYY HH:mm')
        : null,
      subject: subjectSchedule.subject
        ? { name: subjectSchedule.subject.name }
        : undefined,
      pegawai: subjectSchedule.pegawai
        ? {
            name: subjectSchedule.pegawai.name,
            photo: toPegawaiPhotoUrl(
              subjectSchedule.sekolah_id,
              subjectSchedule.pegawai.photo,
            ),
          }
        : undefined,
      kelas: subjectSchedule.kelas
        ? { name: subjectSchedule.kelas.name }
        : undefined,
      room: subjectSchedule.room
        ? { name: subjectSchedule.room.name }
        : undefined,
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
          include: scheduleRelations,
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
      include: scheduleRelations,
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
        include: scheduleRelations,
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
        include: scheduleRelations,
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
