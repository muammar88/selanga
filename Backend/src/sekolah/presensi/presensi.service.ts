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
import { CreatePresensiDto } from './dto/create-presensi.dto';
import { PresensiEntity } from './entities/presensi.entity';
import { toPegawaiPhotoUrl } from '../pegawai/pegawai-photo';
import { plainToInstance } from 'class-transformer';
import moment from 'moment';
import 'moment/locale/id';
import {
  ATTENDANCE_EVALUATION_LABELS,
  DEFAULT_SCHOOL_TIMEZONE,
  EVALUATION_REASONS,
  evaluateAttendancePunctuality,
  formatSchoolDateTime,
  getSchoolDateString,
  getSchoolWeekdayIndex,
  getSchoolWeekdayName,
  isSupportedSchoolTimezone,
  normalizeWorkDayName,
  parseSchoolDate,
  parseSchoolTime,
  schoolDateTimeToInstant,
  toSchoolDateOnly,
} from '../common/time/school-timezone';

moment.locale('id');

@Injectable()
export class PresensiService {
  constructor(private prisma: PrismaService) {}

  private getRecordTimezone(
    evaluationTimezoneSnapshot: string | null,
    schoolTimezone: string | null | undefined,
  ) {
    if (
      evaluationTimezoneSnapshot &&
      isSupportedSchoolTimezone(evaluationTimezoneSnapshot)
    ) {
      return evaluationTimezoneSnapshot;
    }

    return schoolTimezone && isSupportedSchoolTimezone(schoolTimezone)
      ? schoolTimezone
      : DEFAULT_SCHOOL_TIMEZONE;
  }

  async findAll(
    sekolah_id: number,
    date_start?: string,
    date_end?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: { list: any[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;
      const sekolah = await this.prisma.sekolah.findUnique({
        where: { id: sekolah_id },
        select: { timezone: true },
      });
      const timezone =
        sekolah?.timezone && isSupportedSchoolTimezone(sekolah.timezone)
          ? sekolah.timezone
          : DEFAULT_SCHOOL_TIMEZONE;
      const today = toSchoolDateOnly(getSchoolDateString(new Date(), timezone));
      const validDateStart = date_start
        ? toSchoolDateOnly(date_start)
        : undefined;
      const validDateEnd = date_end ? toSchoolDateOnly(date_end) : undefined;

      const hasDateFilter = validDateStart || validDateEnd;
      const dateFilter = hasDateFilter
        ? {
            presensi_date: {
              gte: validDateStart ?? today,
              lte: validDateEnd ?? today,
            },
          }
        : {};

      const where: Prisma.PresensiWhereInput = {
        sekolah_id,
        ...dateFilter,
      };

      const [presensis, total] = await Promise.all([
        this.prisma.presensi.findMany({
          where,
          include: {
            pegawai: {
              include: {
                jabatanSekolah: true,
              },
            },
          },
          orderBy: {
            created_at: 'desc',
          },
          skip,
          take: Number(limit),
        }),
        this.prisma.presensi.count({ where }),
      ]);

      return {
        data: {
          list: presensis.map((presensi) => {
            const timezone = this.getRecordTimezone(
              presensi.evaluation_timezone_snapshot,
              sekolah?.timezone,
            );

            return {
              id: presensi.id,
              pegawai: presensi.pegawai
                ? {
                    id: presensi.pegawai.id,
                    name: presensi.pegawai.name,
                    nip: presensi.pegawai.nip,
                    photo: toPegawaiPhotoUrl(
                      sekolah_id,
                      presensi.pegawai.photo,
                    ),
                    jabatan: presensi.pegawai.jabatanSekolah
                      ? presensi.pegawai.jabatanSekolah.name
                      : null,
                  }
                : null,
              check_in_time: presensi.check_in_time
                ? formatSchoolDateTime(presensi.check_in_time, timezone)
                : null,
              check_out_time: presensi.check_out_time
                ? formatSchoolDateTime(presensi.check_out_time, timezone)
                : null,
              date_presensi: moment
                .utc(presensi.presensi_date)
                .format('DD MMMM YYYY'),
              created_at: formatSchoolDateTime(presensi.created_at, timezone),
              updated_at: presensi.updated_at
                ? formatSchoolDateTime(presensi.updated_at, timezone)
                : null,
              attendance_evaluation: presensi.attendance_evaluation,
              evaluation_label:
                ATTENDANCE_EVALUATION_LABELS[presensi.attendance_evaluation],
              evaluation_reason: presensi.evaluation_reason,
              scheduled_start_time_snapshot:
                presensi.scheduled_start_time_snapshot,
              late_tolerance_minutes_snapshot:
                presensi.late_tolerance_minutes_snapshot,
              evaluation_timezone_snapshot:
                presensi.evaluation_timezone_snapshot,
            };
          }),
          total,
        },
      };
    } catch (error) {
      if (error instanceof RangeError) {
        throw new BadRequestException('Filter tanggal presensi tidak valid');
      }
      throw new InternalServerErrorException(
        'Gagal mengambil data presensi pegawai',
      );
    }
  }

  async findOne(id: number, sekolah_id?: number): Promise<PresensiEntity> {
    try {
      const presensi = await this.prisma.presensi.findFirst({
        where: { id, ...(sekolah_id ? { sekolah_id } : {}) },
      });

      if (!presensi) {
        throw new NotFoundException(`Presensi dengan ID ${id} tidak ditemukan`);
      }

      return plainToInstance(PresensiEntity, presensi);
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal mengambil detail presensi');
    }
  }

  async findDataPegawai(sekolah_id: number) {
    try {
      const pegawais = await this.prisma.pegawai.findMany({
        where: {
          sekolah_id,
        },
        orderBy: {
          created_at: 'desc',
        },
      });

      return {
        data: pegawais.map((pegawai) => ({
          id: pegawai.id,
          name: pegawai.name + (pegawai.nip ? ` (NIP: ${pegawai.nip})` : ''),
          photo: toPegawaiPhotoUrl(sekolah_id, pegawai.photo),
        })),
      };
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal mengambil data pegawai untuk presensi',
      );
    }
  }

  async findOnePegawai(pegawai_id: number, sekolah_id?: number) {
    try {
      return await this.prisma.pegawai.findFirst({
        where: {
          id: Number(pegawai_id),
          ...(sekolah_id ? { sekolah_id } : {}),
        },
      });
    } catch {
      throw new InternalServerErrorException(
        'Gagal mendapatkan data pegawai untuk presensi',
      );
    }
  }

  async isAlreadyPresensi(pegawai_id: number, date_presensi: string) {
    try {
      const data = await this.prisma.presensi.findFirst({
        where: {
          pegawai_id,
          presensi_date: toSchoolDateOnly(date_presensi),
        },
      });

      return Boolean(data);
    } catch {
      return false;
    }
  }

  async create(
    sekolah_id: number,
    createPresensiDto: CreatePresensiDto,
  ): Promise<{ error: string | null; message: string }> {
    return this.createEvaluatedPresensi(
      sekolah_id,
      createPresensiDto.pegawai_id,
      createPresensiDto,
    );
  }

  async createForPegawai(
    sekolah_id: number,
    pegawai_id: number,
    data: Omit<CreatePresensiDto, 'pegawai_id'>,
  ): Promise<{ error: string | null; message: string }> {
    return this.createEvaluatedPresensi(sekolah_id, pegawai_id, data);
  }

  private async createEvaluatedPresensi(
    sekolah_id: number,
    pegawai_id: number,
    data: Omit<CreatePresensiDto, 'pegawai_id'>,
  ): Promise<{ error: string | null; message: string }> {
    try {
      const dateParts = parseSchoolDate(data.date_presensi);
      parseSchoolTime(data.check_in_time);
      parseSchoolTime(data.check_out_time);

      await this.prisma.$transaction(
        async (tx) => {
          const sekolah = await tx.sekolah.findUnique({
            where: { id: sekolah_id },
            select: { id: true, timezone: true },
          });
          if (!sekolah) throw new NotFoundException('Sekolah tidak ditemukan');
          if (!isSupportedSchoolTimezone(sekolah.timezone)) {
            throw new BadRequestException(
              'Zona waktu sekolah tidak valid. Perbarui pengaturan sekolah.',
            );
          }

          const pegawai = await tx.pegawai.findFirst({
            where: { id: Number(pegawai_id), sekolah_id },
            select: { id: true },
          });
          if (!pegawai) {
            throw new NotFoundException(
              'Pegawai tidak ditemukan pada sekolah ini',
            );
          }

          const checkIn = schoolDateTimeToInstant(
            data.date_presensi,
            data.check_in_time,
            sekolah.timezone,
          );
          const checkOut = schoolDateTimeToInstant(
            data.date_presensi,
            data.check_out_time,
            sekolah.timezone,
          );
          const presensiDate = toSchoolDateOnly(data.date_presensi);
          const weekdayIndex = getSchoolWeekdayIndex(
            data.date_presensi,
            sekolah.timezone,
          );
          const weekdayName = normalizeWorkDayName(
            getSchoolWeekdayName(weekdayIndex),
          );
          const [oneTimeHoliday, annualHoliday, workDays] = await Promise.all([
            tx.oneTimeHolliday.findFirst({
              where: {
                sekolah_id,
                holiday: presensiDate,
              },
              select: { id: true },
            }),
            tx.annualHolliday.findFirst({
              where: {
                sekolah_id,
                day: dateParts.day,
                month: dateParts.month,
              },
              select: { id: true },
            }),
            tx.workDay.findMany({
              orderBy: { id: 'asc' },
              select: { id: true, name: true },
            }),
          ]);

          const workDay = workDays.find(
            (day) => normalizeWorkDayName(day.name) === weekdayName,
          );
          const workTime = workDay
            ? await tx.workTime.findUnique({
                where: {
                  sekolah_id_work_day_id: {
                    sekolah_id,
                    work_day_id: workDay.id,
                  },
                },
                select: {
                  scheduled_start_time: true,
                  late_tolerance_minutes: true,
                },
              })
            : null;
          const evaluation = evaluateAttendancePunctuality({
            checkIn,
            presensiDate: data.date_presensi,
            scheduledStartTime: workTime?.scheduled_start_time ?? null,
            lateToleranceMinutes: workTime?.late_tolerance_minutes ?? null,
            timezone: sekolah.timezone,
            holidayReason:
              oneTimeHoliday || annualHoliday
                ? EVALUATION_REASONS.HOLIDAY
                : undefined,
            unavailableReason: workTime
              ? undefined
              : EVALUATION_REASONS.NO_SCHEDULE,
          });

          await tx.presensi.create({
            data: {
              sekolah_id,
              pegawai_id: pegawai.id,
              presensi_date: presensiDate,
              check_in_time: checkIn,
              check_out_time: checkOut,
              attendance_evaluation: evaluation.attendanceEvaluation,
              evaluation_reason: evaluation.evaluationReason,
              scheduled_start_time_snapshot:
                evaluation.scheduledStartTimeSnapshot,
              late_tolerance_minutes_snapshot:
                evaluation.lateToleranceMinutesSnapshot,
              evaluation_timezone_snapshot:
                evaluation.evaluationTimezoneSnapshot,
            },
          });
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
        },
      );
      return { error: null, message: 'Success' };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Pegawai sudah melakukan presensi pada tanggal tersebut',
        );
      }
      if (error instanceof RangeError) {
        throw new BadRequestException(error.message);
      }
      throw new InternalServerErrorException('Gagal menyimpan presensi');
    }
  }

  async remove(presensi_id: number): Promise<void> {
    try {
      await this.prisma.presensi.delete({
        where: { id: presensi_id },
      });
    } catch (error) {
      if (error instanceof ConflictException) throw error;
      throw new InternalServerErrorException('Gagal menghapus presensi');
    }
  }
}
