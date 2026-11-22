import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateAbsensiSiswaDto } from './dto/create-absensi_siswa.dto';
import { UpdateAbsensiSiswaDto } from './dto/update-absensi_siswa.dto';
import {
  DEFAULT_SCHOOL_TIMEZONE,
  getSchoolWeekdayIndex,
  getSchoolWeekdayName,
  isSupportedSchoolTimezone,
  normalizeWorkDayName,
  toSchoolDateOnly,
} from '../common/time/school-timezone';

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
      const sekolah = await this.prisma.sekolah.findUnique({
        where: { uuid },
        select: { id: true, timezone: true },
      });
      if (!sekolah) throw new NotFoundException('Sekolah tidak ditemukan');

      const presensiDate = toSchoolDateOnly(createDto.presensi_date);
      const timezone =
        sekolah.timezone && isSupportedSchoolTimezone(sekolah.timezone)
          ? sekolah.timezone
          : DEFAULT_SCHOOL_TIMEZONE;
      const expectedDay = normalizeWorkDayName(
        getSchoolWeekdayName(
          getSchoolWeekdayIndex(
            createDto.presensi_date.slice(0, 10),
            timezone,
          ),
        ),
      );

      return await this.prisma.$transaction(async (tx) => {
        const locked = await tx.$queryRaw<Array<{ id: number }>>(
          Prisma.sql`
            SELECT "id"
            FROM "SubjectSchedule"
            WHERE "id" = ${createDto.subject_schedule_id}
              AND "sekolah_id" = ${sekolah.id}
            FOR UPDATE
          `,
        );
        if (locked.length !== 1) {
          throw new NotFoundException(
            'Jadwal mata pelajaran tidak tersedia pada sekolah ini',
          );
        }

        const schedule = await tx.subjectSchedule.findFirst({
          where: {
            id: createDto.subject_schedule_id,
            sekolah_id: sekolah.id,
          },
          select: {
            id: true,
            kelas_id: true,
            tahun_ajaran_id: true,
            day: true,
            tahunAjaran: {
              select: { start_date: true, end_date: true },
            },
          },
        });
        if (!schedule) {
          throw new NotFoundException(
            'Jadwal mata pelajaran tidak tersedia pada sekolah ini',
          );
        }
        if (schedule.tahun_ajaran_id === null || !schedule.tahunAjaran) {
          throw new BadRequestException(
            'Jadwal lama belum memiliki tahun ajaran. Tetapkan tahun melalui halaman Jadwal Mata Pelajaran sebelum membuat presensi baru.',
          );
        }
        if (
          presensiDate.getTime() <
            schedule.tahunAjaran.start_date.getTime() ||
          presensiDate.getTime() > schedule.tahunAjaran.end_date.getTime()
        ) {
          throw new BadRequestException(
            'Tanggal presensi berada di luar rentang tahun ajaran jadwal.',
          );
        }
        if (normalizeWorkDayName(schedule.day) !== expectedDay) {
          throw new BadRequestException(
            'Tanggal presensi tidak sesuai dengan hari jadwal.',
          );
        }

        const student = await tx.siswa.findFirst({
          where: {
            id: createDto.siswa_id,
            sekolah_id: sekolah.id,
            kelas_id: schedule.kelas_id,
            status: 'aktif',
          },
          select: { id: true },
        });
        if (!student) {
          throw new BadRequestException(
            'Siswa tidak aktif atau tidak berasal dari kelas jadwal ini.',
          );
        }

        return tx.presensiSiswa.create({
          data: {
            ...createDto,
            sekolah_id: sekolah.id,
            presensi_date: presensiDate,
          },
        });
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (error instanceof RangeError) {
        throw new BadRequestException('Tanggal presensi tidak valid.');
      }
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Presensi siswa untuk jadwal dan tanggal ini sudah tersimpan.',
        );
      }
      console.error(error);
      throw new InternalServerErrorException('Gagal membuat absensi siswa');
    }
  }

  async remove(id: number, sekolah_id: number) {
    try {
      const result = await this.prisma.presensiSiswa.deleteMany({
        where: { id, sekolah_id },
      });
      if (result.count !== 1) {
        throw new NotFoundException('Absensi siswa tidak ditemukan');
      }
      return { message: 'Absensi siswa berhasil dihapus' };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      console.error(error);
      throw new InternalServerErrorException('Gagal menghapus absensi siswa');
    }
  }
}
