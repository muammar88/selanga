import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateWaktuKerjaDto } from './dto/create-waktu-kerja.dto';
import { UpdateWaktuKerjaDto } from './dto/update-waktu-kerja.dto';
import {
  WaktuHariEntity,
  WaktuKerjaEntity,
} from './entities/waktu-kerja.entity';

import moment from 'moment';
import 'moment/locale/id';

moment.locale('id');

@Injectable()
export class WaktuKerjaService {
  constructor(private prisma: PrismaService) {}

  async findAll(
    sekolah_id: number,
  ): Promise<{ data: { list: any[]; total: number } }> {
    try {
      const [masterDays, workTimes] = await Promise.all([
        this.prisma.workDay.findMany({
          orderBy: { id: 'asc' },
        }),
        this.prisma.workTime.findMany({
          where: { sekolah_id },
          include: {
            workDay: true,
          },
        }),
      ]);

      const list = masterDays.map((day) => {
        const config = workTimes.find((wt) => wt.work_day_id === day.id);

        if (config) {
          return {
            id: config.id,
            work_day_id: config.work_day_id,
            start_check_in: config.start_check_in,
            end_check_in: config.end_check_in,
            start_check_out: config.start_check_out,
            end_check_out: config.end_check_out,
            scheduled_start_time: config.scheduled_start_time,
            late_tolerance_minutes: config.late_tolerance_minutes,
            is_complete: Boolean(config.scheduled_start_time),
            waktuHari: plainToInstance(WaktuHariEntity, config.workDay),
            updated_at: config.updated_at
              ? moment(config.updated_at).format('DD MMMM YYYY HH:mm')
              : null,
            is_active: true,
          };
        }

        // Indikasi sebagai hari libur atau belum diaktifkan
        return {
          id: null,
          work_day_id: day.id,
          start_check_in: null,
          end_check_in: null,
          start_check_out: null,
          end_check_out: null,
          scheduled_start_time: null,
          late_tolerance_minutes: 0,
          is_complete: false,
          waktuHari: plainToInstance(WaktuHariEntity, day),
          updated_at: null,
          is_active: false,
        };
      });

      return {
        data: {
          list,
          total: list.length,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal mengambil data waktu kerja',
      );
    }
  }

  async findOne(id: number, sekolah_id?: number): Promise<WaktuKerjaEntity> {
    try {
      const workTime = await this.prisma.workTime.findFirst({
        where: { id, ...(sekolah_id ? { sekolah_id } : {}) },
        include: {
          workDay: true,
        },
      });

      if (!workTime) {
        throw new NotFoundException(
          `Waktu kerja dengan ID ${id} tidak ditemukan`,
        );
      }

      return plainToInstance(WaktuKerjaEntity, {
        id: workTime.id,
        work_day_id: workTime.work_day_id,
        start_check_in: workTime.start_check_in,
        end_check_in: workTime.end_check_in,
        start_check_out: workTime.start_check_out,
        end_check_out: workTime.end_check_out,
        scheduled_start_time: workTime.scheduled_start_time,
        late_tolerance_minutes: workTime.late_tolerance_minutes,
        is_complete: Boolean(workTime.scheduled_start_time),
        waktuHari: plainToInstance(WaktuHariEntity, workTime.workDay),
        updated_at: workTime.updated_at
          ? moment(workTime.updated_at).format('DD MMMM YYYY HH:mm')
          : null,
      });
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException(
        'Gagal mengambil detail waktu kerja',
      );
    }
  }

  async getHariOptions() {
    try {
      const days = await this.prisma.workDay.findMany({
        orderBy: { id: 'asc' },
        select: {
          id: true,
          name: true,
        },
      });
      return days;
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil data hari kerja');
    }
  }

  async create(
    sekolah_id: number,
    CreateWaktuKerjaDto: CreateWaktuKerjaDto,
  ): Promise<WaktuKerjaEntity> {
    try {
      const workDay = await this.prisma.workDay.findUnique({
        where: { id: CreateWaktuKerjaDto.work_day_id },
      });

      if (!workDay) {
        throw new NotFoundException('Waktu hari tidak ditemukan');
      }

      const existing = await this.prisma.workTime.findFirst({
        where: { sekolah_id, work_day_id: CreateWaktuKerjaDto.work_day_id },
      });

      if (existing) {
        throw new ConflictException('Waktu kerja untuk hari ini sudah diatur');
      }

      const workTime = await this.prisma.workTime.create({
        data: {
          sekolah_id,
          work_day_id: CreateWaktuKerjaDto.work_day_id,
          start_check_in: CreateWaktuKerjaDto.start_check_in,
          end_check_in: CreateWaktuKerjaDto.end_check_in,
          start_check_out: CreateWaktuKerjaDto.start_check_out,
          end_check_out: CreateWaktuKerjaDto.end_check_out,
          scheduled_start_time: CreateWaktuKerjaDto.scheduled_start_time,
          late_tolerance_minutes: CreateWaktuKerjaDto.late_tolerance_minutes,
        },
      });

      return plainToInstance(WaktuKerjaEntity, workTime);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof ConflictException
      )
        throw error;
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Waktu kerja untuk hari ini sudah diatur');
      }
      throw new InternalServerErrorException('Gagal membuat data waktu kerja');
    }
  }

  async update(
    workTime: WaktuKerjaEntity,
    UpdateWaktuKerjaDto: UpdateWaktuKerjaDto,
  ): Promise<WaktuKerjaEntity> {
    try {
      if (UpdateWaktuKerjaDto.work_day_id) {
        const workDay = await this.prisma.workDay.findUnique({
          where: { id: UpdateWaktuKerjaDto.work_day_id },
        });

        if (!workDay) {
          throw new NotFoundException('Waktu hari tidak ditemukan');
        }
      }

      const data: any = { ...UpdateWaktuKerjaDto };

      const updated = await this.prisma.workTime.update({
        where: { id: workTime.id },
        data,
      });

      return plainToInstance(WaktuKerjaEntity, updated);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof ConflictException
      )
        throw error;
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Waktu kerja untuk hari itu sudah diatur');
      }
      throw new InternalServerErrorException(
        'Gagal memperbarui data waktu kerja',
      );
    }
  }

  async remove(workTime: WaktuKerjaEntity): Promise<void> {
    try {
      await this.prisma.workTime.delete({
        where: { id: workTime.id },
      });
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal menghapus data waktu kerja',
      );
    }
  }
}
