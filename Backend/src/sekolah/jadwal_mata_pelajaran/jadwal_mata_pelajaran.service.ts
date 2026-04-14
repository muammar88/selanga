import {
  // ConflictException,
  Injectable,
  InternalServerErrorException,
  // NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
//import { CreateJadwalMataPelajaranDto } from './dto/create-jadwal_mata_pelajaran.dto';
import { plainToInstance } from 'class-transformer';
import { PrismaService } from 'src/prisma/prisma.service';
// import { UpdateJadwalMataPelajaranDto } from './dto/update-jadwal_mata_pelajaran.dto';
import { SubjectScheduleEntity } from './entities/subject-schedule-findAll.entity';

import moment from 'moment';
import 'moment/locale/id';

@Injectable()
export class JadwalMataPelajaranService {
  constructor(private prisma: PrismaService) {}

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
}
