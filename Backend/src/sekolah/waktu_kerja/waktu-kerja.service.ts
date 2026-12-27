import {
  BadRequestException,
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
import {
  isCompleteWorkTime,
  validateWorkTimeWindow,
  WORK_TIME_REASON_CODES,
} from '../common/time/work-time-window';
import { isValidSchoolTime } from '../common/time/school-timezone';

import moment from 'moment';
import 'moment/locale/id';

moment.locale('id');

type LockedWorkTimeRow = {
  id: number;
  sekolah_id: number;
  work_day_id: number;
  start_check_in: string | null;
  end_check_in: string | null;
  start_check_out: string | null;
  end_check_out: string | null;
  scheduled_start_time: string | null;
  late_tolerance_minutes: number;
};

@Injectable()
export class WaktuKerjaService {
  constructor(private prisma: PrismaService) {}

  private decorateConfiguration<
    T extends {
      start_check_in: string | null;
      end_check_in: string | null;
      start_check_out: string | null;
      end_check_out: string | null;
      scheduled_start_time: string | null;
    },
  >(config: T) {
    const window = validateWorkTimeWindow(config);
    const complete = isCompleteWorkTime(config);
    const reasonCode = !window.valid
      ? window.reasonCode
      : !config.scheduled_start_time
        ? WORK_TIME_REASON_CODES.INCOMPLETE
        : !isValidSchoolTime(config.scheduled_start_time)
          ? WORK_TIME_REASON_CODES.INVALID
          : null;
    const reason = !window.valid
      ? window.message
      : !config.scheduled_start_time
        ? 'Jam masuk wajib belum dikonfigurasi.'
        : !isValidSchoolTime(config.scheduled_start_time)
          ? 'Jam masuk wajib harus menggunakan format 24 jam HH:mm.'
          : null;

    return {
      ...config,
      is_complete: complete,
      schedule_valid: complete,
      schedule_invalid_reason_code: reasonCode,
      schedule_invalid_reason: reason,
    };
  }

  private validateConfiguration(input: {
    start_check_in: string | null;
    end_check_in: string | null;
    start_check_out: string | null;
    end_check_out: string | null;
    scheduled_start_time: string | null;
  }): void {
    const window = validateWorkTimeWindow(input);
    if (!window.valid) {
      throw new BadRequestException({
        message: window.message,
        reason_code: window.reasonCode,
        field: window.field,
      });
    }
    if (!input.scheduled_start_time) {
      throw new BadRequestException({
        message: 'Jam masuk wajib tidak boleh kosong.',
        reason_code: WORK_TIME_REASON_CODES.INCOMPLETE,
        field: 'scheduled_start_time',
      });
    }
    if (!isValidSchoolTime(input.scheduled_start_time)) {
      throw new BadRequestException({
        message: 'Jam masuk wajib harus menggunakan format 24 jam HH:mm.',
        reason_code: WORK_TIME_REASON_CODES.INVALID,
        field: 'scheduled_start_time',
      });
    }
  }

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
          const decorated = this.decorateConfiguration(config);
          return {
            id: config.id,
            work_day_id: config.work_day_id,
            start_check_in: config.start_check_in,
            end_check_in: config.end_check_in,
            start_check_out: config.start_check_out,
            end_check_out: config.end_check_out,
            scheduled_start_time: config.scheduled_start_time,
            late_tolerance_minutes: config.late_tolerance_minutes,
            is_complete: decorated.is_complete,
            schedule_valid: decorated.schedule_valid,
            schedule_invalid_reason_code:
              decorated.schedule_invalid_reason_code,
            schedule_invalid_reason: decorated.schedule_invalid_reason,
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
          schedule_valid: false,
          schedule_invalid_reason_code: null,
          schedule_invalid_reason: null,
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

  async findOne(id: number, sekolah_id: number): Promise<WaktuKerjaEntity> {
    try {
      const workTime = await this.prisma.workTime.findFirst({
        where: { id, sekolah_id },
        include: {
          workDay: true,
        },
      });

      if (!workTime) {
        throw new NotFoundException(
          `Waktu kerja dengan ID ${id} tidak ditemukan`,
        );
      }

      const decorated = this.decorateConfiguration(workTime);
      return plainToInstance(WaktuKerjaEntity, {
        id: workTime.id,
        sekolah_id: workTime.sekolah_id,
        work_day_id: workTime.work_day_id,
        start_check_in: workTime.start_check_in,
        end_check_in: workTime.end_check_in,
        start_check_out: workTime.start_check_out,
        end_check_out: workTime.end_check_out,
        scheduled_start_time: workTime.scheduled_start_time,
        late_tolerance_minutes: workTime.late_tolerance_minutes,
        is_complete: decorated.is_complete,
        schedule_valid: decorated.schedule_valid,
        schedule_invalid_reason_code: decorated.schedule_invalid_reason_code,
        schedule_invalid_reason: decorated.schedule_invalid_reason,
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
    createWaktuKerjaDto: CreateWaktuKerjaDto,
  ): Promise<WaktuKerjaEntity> {
    try {
      this.validateConfiguration(createWaktuKerjaDto);

      const workDay = await this.prisma.workDay.findUnique({
        where: { id: createWaktuKerjaDto.work_day_id },
      });

      if (!workDay) {
        throw new NotFoundException('Waktu hari tidak ditemukan');
      }

      const existing = await this.prisma.workTime.findFirst({
        where: { sekolah_id, work_day_id: createWaktuKerjaDto.work_day_id },
      });

      if (existing) {
        throw new ConflictException('Waktu kerja untuk hari ini sudah diatur');
      }

      const workTime = await this.prisma.workTime.create({
        data: {
          sekolah_id,
          work_day_id: createWaktuKerjaDto.work_day_id,
          start_check_in: createWaktuKerjaDto.start_check_in,
          end_check_in: createWaktuKerjaDto.end_check_in,
          start_check_out: createWaktuKerjaDto.start_check_out,
          end_check_out: createWaktuKerjaDto.end_check_out,
          scheduled_start_time: createWaktuKerjaDto.scheduled_start_time,
          late_tolerance_minutes: createWaktuKerjaDto.late_tolerance_minutes,
        },
      });

      return plainToInstance(
        WaktuKerjaEntity,
        this.decorateConfiguration(workTime),
      );
    } catch (error) {
      if (
        error instanceof BadRequestException ||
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
    updateWaktuKerjaDto: UpdateWaktuKerjaDto,
  ): Promise<WaktuKerjaEntity> {
    try {
      if (
        !Number.isInteger(workTime?.id) ||
        !Number.isInteger(workTime?.sekolah_id)
      ) {
        throw new NotFoundException('Waktu kerja tidak ditemukan');
      }

      const updated = await this.prisma.$transaction(async (tx) => {
        const locked = await tx.$queryRaw<LockedWorkTimeRow[]>`
          SELECT
            "id",
            "sekolah_id",
            "work_day_id",
            "start_check_in",
            "end_check_in",
            "start_check_out",
            "end_check_out",
            "scheduled_start_time",
            "late_tolerance_minutes"
          FROM "WorkTime"
          WHERE "id" = ${workTime.id}
            AND "sekolah_id" = ${workTime.sekolah_id}
          FOR UPDATE
        `;
        const current = locked[0];
        if (!current) {
          throw new NotFoundException(
            `Waktu kerja dengan ID ${workTime.id} tidak ditemukan`,
          );
        }

        if (updateWaktuKerjaDto.work_day_id !== undefined) {
          const workDay = await tx.workDay.findUnique({
            where: { id: updateWaktuKerjaDto.work_day_id },
          });

          if (!workDay) {
            throw new NotFoundException('Waktu hari tidak ditemukan');
          }
        }

        const merged = {
          start_check_in:
            updateWaktuKerjaDto.start_check_in !== undefined
              ? updateWaktuKerjaDto.start_check_in
              : current.start_check_in,
          end_check_in:
            updateWaktuKerjaDto.end_check_in !== undefined
              ? updateWaktuKerjaDto.end_check_in
              : current.end_check_in,
          start_check_out:
            updateWaktuKerjaDto.start_check_out !== undefined
              ? updateWaktuKerjaDto.start_check_out
              : current.start_check_out,
          end_check_out:
            updateWaktuKerjaDto.end_check_out !== undefined
              ? updateWaktuKerjaDto.end_check_out
              : current.end_check_out,
          scheduled_start_time:
            updateWaktuKerjaDto.scheduled_start_time !== undefined
              ? updateWaktuKerjaDto.scheduled_start_time
              : current.scheduled_start_time,
        };
        this.validateConfiguration(merged);

        const data: Prisma.WorkTimeUpdateInput = {
          ...(updateWaktuKerjaDto.work_day_id !== undefined
            ? {
                workDay: {
                  connect: { id: updateWaktuKerjaDto.work_day_id },
                },
              }
            : {}),
          ...(updateWaktuKerjaDto.start_check_in !== undefined
            ? { start_check_in: updateWaktuKerjaDto.start_check_in }
            : {}),
          ...(updateWaktuKerjaDto.end_check_in !== undefined
            ? { end_check_in: updateWaktuKerjaDto.end_check_in }
            : {}),
          ...(updateWaktuKerjaDto.start_check_out !== undefined
            ? { start_check_out: updateWaktuKerjaDto.start_check_out }
            : {}),
          ...(updateWaktuKerjaDto.end_check_out !== undefined
            ? { end_check_out: updateWaktuKerjaDto.end_check_out }
            : {}),
          ...(updateWaktuKerjaDto.scheduled_start_time !== undefined
            ? {
                scheduled_start_time: updateWaktuKerjaDto.scheduled_start_time,
              }
            : {}),
          ...(updateWaktuKerjaDto.late_tolerance_minutes !== undefined
            ? {
                late_tolerance_minutes:
                  updateWaktuKerjaDto.late_tolerance_minutes,
              }
            : {}),
        };

        return tx.workTime.update({
          where: { id: current.id },
          data,
        });
      });

      return plainToInstance(
        WaktuKerjaEntity,
        this.decorateConfiguration(updated),
      );
    } catch (error) {
      if (
        error instanceof BadRequestException ||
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
