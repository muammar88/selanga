import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { AttendanceEvaluation, PermitType, Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  ATTENDANCE_EVALUATION_LABELS,
  EVALUATION_REASONS,
  evaluateAttendancePunctuality,
  formatDateOnly,
  formatSchoolTime,
  normalizeWorkDayName,
  parseSchoolDate,
  toSchoolDateOnly,
} from 'src/sekolah/common/time/school-timezone';
import { AttendanceHistoryQueryDto } from './dto/attendance-query.dto';
import {
  countDatesInMonth,
  formatAttendanceMoment,
  getAttendanceDateContext,
  getAttendanceSchool,
  MobileAttendanceIdentity,
  resolveMonthRange,
} from './attendance-support';

const PERMIT_LABELS: Record<PermitType, string> = {
  [PermitType.dinas_luar]: 'Dinas luar',
  [PermitType.izin]: 'Izin',
  [PermitType.cuti_hamil]: 'Cuti hamil',
  [PermitType.sakit]: 'Sakit',
};

type AttendanceCapability = {
  allowed: boolean;
  reason_code: string;
  reason: string;
};

type TodayCapabilities = {
  check_in: AttendanceCapability;
  check_out: AttendanceCapability;
};

@Injectable()
export class MobileEmployeeAttendanceService {
  constructor(private readonly prisma: PrismaService) {}

  async getToday(identity: MobileAttendanceIdentity, now: Date = new Date()) {
    try {
      return await this.buildToday(identity, now);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(
        'Gagal mengambil status absensi pegawai',
      );
    }
  }

  async checkIn(identity: MobileAttendanceIdentity, now: Date = new Date()) {
    try {
      const current = await this.buildToday(identity, now);
      if (current.check_in) {
        return {
          action: {
            type: 'check_in',
            success: true,
            already_recorded: true,
          },
          status: current,
        };
      }
      if (!current.capabilities.check_in.allowed) {
        throw new BadRequestException(current.capabilities.check_in.reason);
      }

      const school = await getAttendanceSchool(this.prisma, identity);
      const dateContext = getAttendanceDateContext(school.timezone, now);
      const checkIn = now;
      const evaluation = evaluateAttendancePunctuality({
        checkIn,
        presensiDate: dateContext.date,
        scheduledStartTime: current.work_schedule?.scheduled_start_time ?? null,
        lateToleranceMinutes:
          current.work_schedule?.late_tolerance_minutes ?? null,
        timezone: school.timezone,
        holidayReason: current.holiday ? EVALUATION_REASONS.HOLIDAY : undefined,
        unavailableReason:
          current.work_schedule == null
            ? EVALUATION_REASONS.NO_SCHEDULE
            : undefined,
      });

      await this.prisma.presensi.upsert({
        where: {
          pegawai_id_presensi_date: {
            pegawai_id: identity.pegawai_id,
            presensi_date: toSchoolDateOnly(dateContext.date),
          },
        },
        create: {
          sekolah_id: identity.sekolah_id,
          pegawai_id: identity.pegawai_id,
          presensi_date: toSchoolDateOnly(dateContext.date),
          check_in_time: checkIn,
          attendance_evaluation: evaluation.attendanceEvaluation,
          evaluation_reason: evaluation.evaluationReason,
          scheduled_start_time_snapshot: evaluation.scheduledStartTimeSnapshot,
          late_tolerance_minutes_snapshot:
            evaluation.lateToleranceMinutesSnapshot,
          evaluation_timezone_snapshot: evaluation.evaluationTimezoneSnapshot,
        },
        update: {},
      });

      const status = await this.buildToday(identity, now);
      return {
        action: {
          type: 'check_in',
          success: true,
          already_recorded: false,
        },
        status,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const status = await this.buildToday(identity, now);
        return {
          action: {
            type: 'check_in',
            success: true,
            already_recorded: true,
          },
          status,
        };
      }
      throw new InternalServerErrorException('Gagal mencatat absensi masuk');
    }
  }

  async checkOut(identity: MobileAttendanceIdentity, now: Date = new Date()) {
    try {
      const current = await this.buildToday(identity, now);
      if (!current.check_in) {
        throw new BadRequestException(
          'Absensi masuk harus dicatat sebelum absensi pulang',
        );
      }
      if (current.check_out) {
        return {
          action: {
            type: 'check_out',
            success: true,
            already_recorded: true,
          },
          status: current,
        };
      }
      if (!current.capabilities.check_out.allowed) {
        throw new BadRequestException(current.capabilities.check_out.reason);
      }

      const school = await getAttendanceSchool(this.prisma, identity);
      const dateContext = getAttendanceDateContext(school.timezone, now);
      const updated = await this.prisma.presensi.updateMany({
        where: {
          sekolah_id: identity.sekolah_id,
          pegawai_id: identity.pegawai_id,
          presensi_date: toSchoolDateOnly(dateContext.date),
          check_in_time: { not: null },
          check_out_time: null,
        },
        data: { check_out_time: now },
      });

      const status = await this.buildToday(identity, now);
      if (!status.check_out) {
        if (!updated.count) {
          throw new ConflictException(
            'Status absensi berubah. Muat ulang sebelum mencoba lagi.',
          );
        }
        throw new InternalServerErrorException(
          'Absensi pulang belum dapat dikonfirmasi',
        );
      }

      return {
        action: {
          type: 'check_out',
          success: true,
          already_recorded: updated.count === 0,
        },
        status,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException('Gagal mencatat absensi pulang');
    }
  }

  async getHistory(
    identity: MobileAttendanceIdentity,
    query: AttendanceHistoryQueryDto,
    now: Date = new Date(),
  ) {
    try {
      const school = await getAttendanceSchool(this.prisma, identity);
      const range = resolveMonthRange(query.month, school.timezone, now);
      const where: Prisma.PresensiWhereInput = {
        sekolah_id: identity.sekolah_id,
        pegawai_id: identity.pegawai_id,
        presensi_date: { gte: range.start, lte: range.end },
      };
      const page = query.page ?? 1;
      const limit = query.limit ?? 20;

      const [items, total, evaluationGroups, checkOutCount, permits] =
        await Promise.all([
          this.prisma.presensi.findMany({
            where,
            orderBy: [{ presensi_date: 'desc' }, { id: 'desc' }],
            skip: (page - 1) * limit,
            take: limit,
            select: {
              id: true,
              presensi_date: true,
              check_in_time: true,
              check_out_time: true,
              attendance_evaluation: true,
              evaluation_reason: true,
              scheduled_start_time_snapshot: true,
              late_tolerance_minutes_snapshot: true,
              evaluation_timezone_snapshot: true,
            },
          }),
          this.prisma.presensi.count({ where }),
          this.prisma.presensi.groupBy({
            by: ['attendance_evaluation'],
            where,
            _count: { _all: true },
          }),
          this.prisma.presensi.count({
            where: { ...where, check_out_time: { not: null } },
          }),
          this.prisma.permit.findMany({
            where: {
              sekolah_id: identity.sekolah_id,
              pegawai_id: identity.pegawai_id,
              start_permit_date: { lte: range.end },
              end_permit_date: { gte: range.start },
            },
            orderBy: [{ start_permit_date: 'desc' }, { id: 'desc' }],
            select: {
              id: true,
              type: true,
              start_permit_date: true,
              end_permit_date: true,
            },
          }),
        ]);

      const counts = new Map<AttendanceEvaluation, number>();
      for (const group of evaluationGroups) {
        counts.set(group.attendance_evaluation, group._count._all);
      }
      const onTime = counts.get(AttendanceEvaluation.ON_TIME) ?? 0;
      const late = counts.get(AttendanceEvaluation.LATE) ?? 0;
      const notEvaluated = counts.get(AttendanceEvaluation.NOT_EVALUATED) ?? 0;
      const permitDays: Record<PermitType, number> = {
        [PermitType.dinas_luar]: 0,
        [PermitType.izin]: 0,
        [PermitType.cuti_hamil]: 0,
        [PermitType.sakit]: 0,
      };
      for (const permit of permits) {
        permitDays[permit.type] += countDatesInMonth(
          permit.start_permit_date,
          permit.end_permit_date,
          range,
        );
      }

      return {
        server_time: now.toISOString(),
        timezone: school.timezone,
        month: range.month,
        items: items.map((record) => ({
          id: record.id,
          date: formatDateOnly(record.presensi_date),
          check_in: formatAttendanceMoment(
            record.check_in_time,
            record.evaluation_timezone_snapshot,
            school.timezone,
          ),
          check_out: formatAttendanceMoment(
            record.check_out_time,
            record.evaluation_timezone_snapshot,
            school.timezone,
          ),
          attendance_evaluation: record.attendance_evaluation,
          evaluation_label:
            ATTENDANCE_EVALUATION_LABELS[record.attendance_evaluation],
          evaluation_reason: record.evaluation_reason,
          scheduled_start_time_snapshot: record.scheduled_start_time_snapshot,
          late_tolerance_minutes_snapshot:
            record.late_tolerance_minutes_snapshot,
          evaluation_timezone_snapshot: record.evaluation_timezone_snapshot,
        })),
        total,
        page,
        limit,
        summary: {
          total_records: total,
          on_time: onTime,
          late,
          not_evaluated: notEvaluated,
          present: onTime + late,
          late_included_in_present: true,
          check_out_recorded: checkOutCount,
          permit_days: {
            izin: permitDays[PermitType.izin],
            sakit: permitDays[PermitType.sakit],
            cuti_hamil: permitDays[PermitType.cuti_hamil],
            dinas_luar: permitDays[PermitType.dinas_luar],
          },
        },
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (error instanceof RangeError) {
        throw new BadRequestException(error.message);
      }
      throw new InternalServerErrorException(
        'Gagal mengambil riwayat absensi pegawai',
      );
    }
  }

  private async buildToday(identity: MobileAttendanceIdentity, now: Date) {
    const school = await getAttendanceSchool(this.prisma, identity);
    const dateContext = getAttendanceDateContext(school.timezone, now);
    const presensiDate = toSchoolDateOnly(dateContext.date);
    const dateParts = parseSchoolDate(dateContext.date);
    const [record, oneTimeHoliday, annualHoliday, permit, workDays] =
      await Promise.all([
        this.prisma.presensi.findFirst({
          where: {
            sekolah_id: identity.sekolah_id,
            pegawai_id: identity.pegawai_id,
            presensi_date: presensiDate,
          },
          select: {
            id: true,
            check_in_time: true,
            check_out_time: true,
            attendance_evaluation: true,
            evaluation_reason: true,
            scheduled_start_time_snapshot: true,
            late_tolerance_minutes_snapshot: true,
            evaluation_timezone_snapshot: true,
          },
        }),
        this.prisma.oneTimeHolliday.findFirst({
          where: {
            sekolah_id: identity.sekolah_id,
            holiday: presensiDate,
          },
          orderBy: { id: 'desc' },
          select: { id: true, desc: true },
        }),
        this.prisma.annualHolliday.findFirst({
          where: {
            sekolah_id: identity.sekolah_id,
            day: dateParts.day,
            month: dateParts.month,
          },
          orderBy: { id: 'desc' },
          select: { id: true, desc: true },
        }),
        this.prisma.permit.findFirst({
          where: {
            sekolah_id: identity.sekolah_id,
            pegawai_id: identity.pegawai_id,
            start_permit_date: { lte: presensiDate },
            end_permit_date: { gte: presensiDate },
          },
          orderBy: [{ start_permit_date: 'desc' }, { id: 'desc' }],
          select: {
            id: true,
            type: true,
            start_permit_date: true,
            end_permit_date: true,
          },
        }),
        this.prisma.workDay.findMany({
          orderBy: { id: 'asc' },
          select: { id: true, name: true },
        }),
      ]);

    const workDay = workDays.find(
      (day) => normalizeWorkDayName(day.name) === dateContext.weekday,
    );
    const workTime = workDay
      ? await this.prisma.workTime.findUnique({
          where: {
            sekolah_id_work_day_id: {
              sekolah_id: identity.sekolah_id,
              work_day_id: workDay.id,
            },
          },
          select: {
            id: true,
            start_check_in: true,
            end_check_in: true,
            start_check_out: true,
            end_check_out: true,
            scheduled_start_time: true,
            late_tolerance_minutes: true,
          },
        })
      : null;
    const holiday = oneTimeHoliday
      ? {
          type: 'one_time' as const,
          description: oneTimeHoliday.desc,
        }
      : annualHoliday
        ? {
            type: 'annual' as const,
            description: annualHoliday.desc,
          }
        : null;
    const permitValue = permit
      ? {
          id: permit.id,
          type: permit.type,
          label: PERMIT_LABELS[permit.type],
          start_date: formatDateOnly(permit.start_permit_date),
          end_date: formatDateOnly(permit.end_permit_date),
        }
      : null;
    const capabilities = this.getCapabilities({
      hasCheckIn: record?.check_in_time != null,
      hasCheckOut: record?.check_out_time != null,
      holiday: holiday != null,
      hasPermit: permitValue != null,
      permitLabel: permitValue?.label ?? null,
      workTime,
      currentTime: dateContext.time,
    });

    return {
      server_time: now.toISOString(),
      server_time_display: formatSchoolTime(now, school.timezone),
      timezone: school.timezone,
      date: dateContext.date,
      weekday: dateContext.weekdayName,
      holiday,
      permit: permitValue,
      work_schedule: workTime
        ? {
            work_time_id: workTime.id,
            work_day_name: workDay?.name ?? dateContext.weekdayName,
            start_check_in: workTime.start_check_in,
            end_check_in: workTime.end_check_in,
            start_check_out: workTime.start_check_out,
            end_check_out: workTime.end_check_out,
            scheduled_start_time: workTime.scheduled_start_time,
            late_tolerance_minutes: workTime.late_tolerance_minutes,
          }
        : null,
      check_in: record?.check_in_time
        ? {
            ...formatAttendanceMoment(
              record.check_in_time,
              record.evaluation_timezone_snapshot,
              school.timezone,
            ),
            attendance_evaluation: record.attendance_evaluation,
            evaluation_label:
              ATTENDANCE_EVALUATION_LABELS[record.attendance_evaluation],
            evaluation_reason: record.evaluation_reason,
          }
        : null,
      check_out: record?.check_out_time
        ? formatAttendanceMoment(
            record.check_out_time,
            record.evaluation_timezone_snapshot,
            school.timezone,
          )
        : null,
      capabilities,
    };
  }

  private getCapabilities(input: {
    hasCheckIn: boolean;
    hasCheckOut: boolean;
    holiday: boolean;
    hasPermit: boolean;
    permitLabel: string | null;
    workTime: {
      start_check_in: string | null;
      end_check_in: string | null;
      start_check_out: string | null;
      end_check_out: string | null;
      scheduled_start_time: string | null;
    } | null;
    currentTime: string;
  }): TodayCapabilities {
    const unavailable = (
      reasonCode: string,
      reason: string,
    ): AttendanceCapability => ({
      allowed: false,
      reason_code: reasonCode,
      reason,
    });
    const ready: AttendanceCapability = {
      allowed: true,
      reason_code: 'ready',
      reason: 'Absensi dapat dicatat sekarang.',
    };

    if (input.hasCheckOut) {
      const completed = unavailable(
        'completed',
        'Absensi masuk dan pulang hari ini sudah lengkap.',
      );
      return { check_in: completed, check_out: completed };
    }
    if (input.hasCheckIn) {
      const checkOut = this.getCheckOutCapability(input);
      return {
        check_in: unavailable(
          'already_recorded',
          'Absensi masuk hari ini sudah tercatat.',
        ),
        check_out: checkOut,
      };
    }
    if (input.holiday) {
      const holiday = unavailable('holiday', 'Hari ini hari libur sekolah.');
      return { check_in: holiday, check_out: holiday };
    }
    if (input.hasPermit) {
      const permit = unavailable(
        'permit',
        `Anda memiliki catatan ${input.permitLabel ?? 'izin'} pada hari ini.`,
      );
      return { check_in: permit, check_out: permit };
    }
    if (!input.workTime) {
      const noSchedule = unavailable(
        'schedule_unavailable',
        'Jadwal kerja untuk hari ini tidak tersedia.',
      );
      return { check_in: noSchedule, check_out: noSchedule };
    }
    if (
      !input.workTime.start_check_in ||
      !input.workTime.end_check_in ||
      !input.workTime.scheduled_start_time
    ) {
      const incomplete = unavailable(
        'work_time_incomplete',
        'Jam masuk pada jadwal kerja belum lengkap.',
      );
      return { check_in: incomplete, check_out: incomplete };
    }
    if (
      input.currentTime < input.workTime.start_check_in ||
      input.currentTime > input.workTime.end_check_in
    ) {
      return {
        check_in: unavailable(
          'check_in_window_closed',
          `Absensi masuk hanya dapat dilakukan pukul ${input.workTime.start_check_in}–${input.workTime.end_check_in}.`,
        ),
        check_out: unavailable(
          'check_in_required',
          'Absensi masuk belum tercatat.',
        ),
      };
    }

    return {
      check_in: ready,
      check_out: unavailable(
        'check_in_required',
        'Absensi masuk belum tercatat.',
      ),
    };
  }

  private getCheckOutCapability(input: {
    holiday: boolean;
    hasPermit: boolean;
    permitLabel: string | null;
    workTime: {
      start_check_out: string | null;
      end_check_out: string | null;
    } | null;
    currentTime: string;
  }): AttendanceCapability {
    if (input.holiday) {
      return {
        allowed: false,
        reason_code: 'holiday',
        reason: 'Hari ini hari libur sekolah.',
      };
    }
    if (input.hasPermit) {
      return {
        allowed: false,
        reason_code: 'permit',
        reason: `Anda memiliki catatan ${input.permitLabel ?? 'izin'} pada hari ini.`,
      };
    }
    if (!input.workTime?.start_check_out || !input.workTime?.end_check_out) {
      return {
        allowed: false,
        reason_code: 'work_time_incomplete',
        reason: 'Jam pulang pada jadwal kerja belum lengkap.',
      };
    }
    if (
      input.currentTime < input.workTime.start_check_out ||
      input.currentTime > input.workTime.end_check_out
    ) {
      return {
        allowed: false,
        reason_code: 'check_out_window_closed',
        reason: `Absensi pulang hanya dapat dilakukan pukul ${input.workTime.start_check_out}–${input.workTime.end_check_out}.`,
      };
    }

    return {
      allowed: true,
      reason_code: 'ready',
      reason: 'Absensi pulang dapat dicatat sekarang.',
    };
  }
}
