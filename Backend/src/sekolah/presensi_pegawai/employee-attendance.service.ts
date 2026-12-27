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
  isValidSchoolTime,
  normalizeWorkDayName,
  parseSchoolDate,
  toSchoolDateOnly,
} from 'src/sekolah/common/time/school-timezone';
import {
  isCompleteWorkTime,
  validateWorkTimeWindow,
} from 'src/sekolah/common/time/work-time-window';
import { EmployeeAttendanceHistoryQueryDto } from './dto/employee-attendance-history-query.dto';
import {
  countDatesInMonth,
  formatAttendanceMoment,
  getAttendanceDateContext,
  getAttendanceSchool,
  EmployeeAttendanceIdentity,
  resolveMonthRange,
  type EmployeeAttendanceLocationPayload,
} from './attendance-support';

const PERMIT_LABELS: Record<PermitType, string> = {
  [PermitType.dinas_luar]: 'Dinas luar',
  [PermitType.izin]: 'Izin',
  [PermitType.cuti_hamil]: 'Cuti hamil',
  [PermitType.sakit]: 'Sakit',
};

export const LOCATION_POLICY = {
  maximumAgeMs: 60_000,
  maximumFutureSkewMs: 30_000,
  maximumAccuracyMeters: 100,
} as const;

type AttendanceCapability = {
  allowed: boolean;
  reason_code: string;
  reason: string;
};

type TodayCapabilities = {
  check_in: AttendanceCapability;
  check_out: AttendanceCapability;
};

type AttendanceSchool = Awaited<ReturnType<typeof getAttendanceSchool>>;

type LocationVerification = {
  distance_meters: number;
  accuracy_meters: number;
  radius_meters: number;
};

const attendanceError = (
  message: string,
  reasonCode: string,
): BadRequestException =>
  new BadRequestException({
    message,
    reason_code: reasonCode,
  });

const isUniqueConstraintError = (error: unknown): boolean => {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return error.code === 'P2002';
  }
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'P2002'
  );
};

export const calculateDistanceMeters = (
  fromLatitude: number,
  fromLongitude: number,
  toLatitude: number,
  toLongitude: number,
): number => {
  const earthRadiusMeters = 6_371_008.8;
  const toRadians = (value: number) => (value * Math.PI) / 180;
  const latitudeDelta = toRadians(toLatitude - fromLatitude);
  const longitudeDelta = toRadians(toLongitude - fromLongitude);
  const fromLatitudeRadians = toRadians(fromLatitude);
  const toLatitudeRadians = toRadians(toLatitude);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(fromLatitudeRadians) *
      Math.cos(toLatitudeRadians) *
      Math.sin(longitudeDelta / 2) ** 2;

  return (
    2 *
    earthRadiusMeters *
    Math.atan2(Math.sqrt(haversine), Math.sqrt(Math.max(0, 1 - haversine)))
  );
};

export const isWithinAttendanceRadius = (
  distanceMeters: number,
  radiusMeters: number,
): boolean => Number.isFinite(distanceMeters) && distanceMeters <= radiusMeters;

const getLocationConfiguration = (school: AttendanceSchool) => {
  const configured =
    school.latitude != null &&
    Number.isFinite(school.latitude) &&
    school.latitude >= -90 &&
    school.latitude <= 90 &&
    school.longitude != null &&
    Number.isFinite(school.longitude) &&
    school.longitude >= -180 &&
    school.longitude <= 180 &&
    school.attendance_radius != null &&
    Number.isFinite(school.attendance_radius) &&
    school.attendance_radius > 0;

  return {
    configured,
    radius_meters: configured ? school.attendance_radius : null,
    required: true as const,
  };
};

@Injectable()
export class EmployeeAttendanceService {
  constructor(private readonly prisma: PrismaService) {}

  async getToday(identity: EmployeeAttendanceIdentity, now: Date = new Date()) {
    try {
      return await this.buildToday(identity, now);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(
        'Gagal mengambil status absensi pegawai',
      );
    }
  }

  async checkIn(
    identity: EmployeeAttendanceIdentity,
    location: EmployeeAttendanceLocationPayload,
    now: Date = new Date(),
  ) {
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
        throw attendanceError(
          current.capabilities.check_in.reason,
          current.capabilities.check_in.reason_code,
        );
      }

      const school = await getAttendanceSchool(this.prisma, identity);
      const verification = this.validateLocation(school, location, now);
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
          check_in_latitude: location.latitude,
          check_in_longitude: location.longitude,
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
          verification: this.formatVerification(verification),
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

  async checkOut(
    identity: EmployeeAttendanceIdentity,
    location: EmployeeAttendanceLocationPayload,
    now: Date = new Date(),
  ) {
    try {
      const current = await this.buildToday(identity, now);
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
        throw attendanceError(
          current.capabilities.check_out.reason,
          current.capabilities.check_out.reason_code,
        );
      }

      const school = await getAttendanceSchool(this.prisma, identity);
      const verification = this.validateLocation(school, location, now);
      const dateContext = getAttendanceDateContext(school.timezone, now);
      const presensiDate = toSchoolDateOnly(dateContext.date);
      const checkOutData = {
        check_out_time: now,
        check_out_latitude: location.latitude,
        check_out_longitude: location.longitude,
      };
      const updated = await this.prisma.presensi.updateMany({
        where: {
          sekolah_id: identity.sekolah_id,
          pegawai_id: identity.pegawai_id,
          presensi_date: presensiDate,
          check_out_time: null,
        },
        data: checkOutData,
      });
      let alreadyRecorded = updated.count === 0;

      if (updated.count === 0) {
        try {
          await this.prisma.presensi.create({
            data: {
              sekolah_id: identity.sekolah_id,
              pegawai_id: identity.pegawai_id,
              presensi_date: presensiDate,
              check_in_time: null,
              check_in_latitude: null,
              check_in_longitude: null,
              ...checkOutData,
              attendance_evaluation: AttendanceEvaluation.NOT_EVALUATED,
              evaluation_reason: EVALUATION_REASONS.CHECK_OUT_WITHOUT_CHECK_IN,
              scheduled_start_time_snapshot: null,
              late_tolerance_minutes_snapshot: null,
              evaluation_timezone_snapshot: school.timezone,
            },
          });
          alreadyRecorded = false;
        } catch (writeError) {
          if (!isUniqueConstraintError(writeError)) throw writeError;

          const retried = await this.prisma.presensi.updateMany({
            where: {
              sekolah_id: identity.sekolah_id,
              pegawai_id: identity.pegawai_id,
              presensi_date: presensiDate,
              check_out_time: null,
            },
            data: checkOutData,
          });
          if (retried.count > 0) {
            alreadyRecorded = false;
          } else {
            const persisted = await this.prisma.presensi.findFirst({
              where: {
                sekolah_id: identity.sekolah_id,
                pegawai_id: identity.pegawai_id,
                presensi_date: presensiDate,
              },
              select: { check_out_time: true },
            });
            if (!persisted?.check_out_time) {
              throw new ConflictException(
                'Status absensi berubah. Muat ulang sebelum mencoba lagi.',
              );
            }
            alreadyRecorded = true;
          }
        }
      }

      const status = await this.buildToday(identity, now);
      if (!status.check_out) {
        throw new InternalServerErrorException(
          'Absensi pulang belum dapat dikonfirmasi',
        );
      }

      return {
        action: {
          type: 'check_out',
          success: true,
          already_recorded: alreadyRecorded,
          verification: this.formatVerification(verification),
        },
        status,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException('Gagal mencatat absensi pulang');
    }
  }

  async getHistory(
    identity: EmployeeAttendanceIdentity,
    query: EmployeeAttendanceHistoryQueryDto,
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

  private validateLocation(
    school: AttendanceSchool,
    location: EmployeeAttendanceLocationPayload,
    now: Date,
  ): LocationVerification {
    if (
      !Number.isFinite(location.latitude) ||
      location.latitude < -90 ||
      location.latitude > 90 ||
      !Number.isFinite(location.longitude) ||
      location.longitude < -180 ||
      location.longitude > 180 ||
      !Number.isFinite(location.accuracy) ||
      location.accuracy < 0
    ) {
      throw attendanceError(
        'Data lokasi perangkat tidak valid. Ambil ulang lokasi lalu coba lagi.',
        'invalid_location',
      );
    }

    const configuration = getLocationConfiguration(school);
    if (
      !configuration.configured ||
      school.latitude == null ||
      school.longitude == null ||
      school.attendance_radius == null
    ) {
      throw attendanceError(
        'Lokasi absensi sekolah belum lengkap. Hubungi operator sekolah sebelum mencoba lagi.',
        'location_not_configured',
      );
    }

    const capturedAt = new Date(location.captured_at);
    if (Number.isNaN(capturedAt.getTime())) {
      throw attendanceError(
        'Waktu pengambilan lokasi tidak valid. Ambil ulang lokasi.',
        'invalid_location',
      );
    }
    const ageMs = now.getTime() - capturedAt.getTime();
    if (ageMs > LOCATION_POLICY.maximumAgeMs) {
      throw attendanceError(
        'Lokasi perangkat sudah terlalu lama. Ambil ulang lokasi sebelum absen.',
        'location_stale',
      );
    }
    if (ageMs < -LOCATION_POLICY.maximumFutureSkewMs) {
      throw attendanceError(
        'Waktu lokasi perangkat tidak sesuai dengan server. Periksa jam perangkat.',
        'location_from_future',
      );
    }

    const maximumAccuracy = Math.min(
      LOCATION_POLICY.maximumAccuracyMeters,
      school.attendance_radius,
    );
    if (location.accuracy > maximumAccuracy) {
      throw attendanceError(
        `Akurasi lokasi ${Math.round(location.accuracy)} meter belum cukup. Tunggu sinyal lokasi membaik lalu coba lagi.`,
        'location_accuracy_insufficient',
      );
    }

    const distance = calculateDistanceMeters(
      school.latitude,
      school.longitude,
      location.latitude,
      location.longitude,
    );
    if (!isWithinAttendanceRadius(distance, school.attendance_radius)) {
      throw attendanceError(
        `Posisi Anda berada ${Math.round(distance)} meter dari pusat sekolah, di luar radius ${Math.round(school.attendance_radius)} meter.`,
        'outside_attendance_area',
      );
    }

    return {
      distance_meters: distance,
      accuracy_meters: location.accuracy,
      radius_meters: school.attendance_radius,
    };
  }

  private formatVerification(verification: LocationVerification) {
    return {
      distance_meters: Math.round(verification.distance_meters * 100) / 100,
      accuracy_meters: Math.round(verification.accuracy_meters * 100) / 100,
      radius_meters: verification.radius_meters,
    };
  }

  private async buildToday(identity: EmployeeAttendanceIdentity, now: Date) {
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
    const location = getLocationConfiguration(school);
    if (!location.configured) {
      const unavailable = {
        allowed: false,
        reason_code: 'location_not_configured',
        reason:
          'Lokasi absensi sekolah belum lengkap. Hubungi operator sekolah.',
      };
      if (record?.check_in_time == null) {
        capabilities.check_in = unavailable;
        capabilities.check_out = unavailable;
      } else if (record.check_out_time == null) {
        capabilities.check_out = unavailable;
      }
    }
    const workTimeWindow = workTime ? validateWorkTimeWindow(workTime) : null;
    const workTimeComplete = workTime ? isCompleteWorkTime(workTime) : false;
    const workTimeReasonCode = workTimeComplete
      ? null
      : (workTimeWindow?.reasonCode ??
        (workTime?.scheduled_start_time == null
          ? 'work_time_incomplete'
          : workTime.scheduled_start_time &&
              !isValidSchoolTime(workTime.scheduled_start_time)
            ? 'work_time_invalid'
            : 'work_time_incomplete'));
    const workTimeIncompleteReason = !workTime
      ? null
      : workTimeComplete
        ? null
        : (workTimeWindow?.message ??
          (workTime.scheduled_start_time == null
            ? 'Jam masuk wajib pada jadwal kerja belum dikonfigurasi.'
            : isValidSchoolTime(workTime.scheduled_start_time)
              ? 'Konfigurasi rentang waktu kerja belum lengkap.'
              : 'Jam masuk wajib harus menggunakan format 24 jam HH:mm.'));

    return {
      server_time: now.toISOString(),
      server_time_display: formatSchoolTime(now, school.timezone),
      timezone: school.timezone,
      date: dateContext.date,
      weekday: dateContext.weekdayName,
      holiday,
      permit: permitValue,
      location,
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
            schedule_valid: workTimeComplete,
            schedule_invalid_reason_code: workTimeReasonCode,
            schedule_invalid_reason: workTimeIncompleteReason,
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

    const validation = validateWorkTimeWindow(input.workTime);
    if (!validation.valid) {
      const invalid = unavailable(
        validation.reasonCode ?? 'work_time_invalid',
        validation.message ?? 'Konfigurasi rentang waktu kerja tidak valid.',
      );
      return { check_in: invalid, check_out: invalid };
    }
    if (!input.workTime.scheduled_start_time) {
      const incomplete = unavailable(
        'work_time_incomplete',
        'Jam masuk wajib pada jadwal kerja belum dikonfigurasi.',
      );
      return { check_in: incomplete, check_out: incomplete };
    }
    if (!isValidSchoolTime(input.workTime.scheduled_start_time)) {
      const invalid = unavailable(
        'work_time_invalid',
        'Jam masuk wajib harus menggunakan format 24 jam HH:mm.',
      );
      return { check_in: invalid, check_out: invalid };
    }
    if (input.hasCheckIn && input.hasCheckOut) {
      const completed = unavailable(
        'completed',
        'Absensi masuk dan pulang hari ini sudah lengkap.',
      );
      return { check_in: completed, check_out: completed };
    }
    if (input.hasCheckOut && !input.hasCheckIn) {
      return {
        check_in: unavailable(
          'check_in_unavailable_after_check_out',
          'Absensi pulang sudah tercatat, tetapi absensi masuk belum tercatat.',
        ),
        check_out: unavailable(
          'already_recorded',
          'Absensi pulang hari ini sudah tercatat.',
        ),
      };
    }

    const schedule = {
      startCheckIn: input.workTime.start_check_in!,
      endCheckIn: input.workTime.end_check_in!,
      startCheckOut: input.workTime.start_check_out!,
      endCheckOut: input.workTime.end_check_out!,
    };

    return {
      check_in: input.hasCheckIn
        ? unavailable(
            'already_recorded',
            'Absensi masuk hari ini sudah tercatat.',
          )
        : this.getCheckInCapability({
            schedule,
            currentTime: input.currentTime,
            holiday: input.holiday,
            hasPermit: input.hasPermit,
            permitLabel: input.permitLabel,
            ready,
            unavailable,
          }),
      check_out: this.getCheckOutCapability({
        hasCheckIn: input.hasCheckIn,
        hasCheckOut: input.hasCheckOut,
        holiday: input.holiday,
        hasPermit: input.hasPermit,
        permitLabel: input.permitLabel,
        schedule,
        currentTime: input.currentTime,
        ready,
        unavailable,
      }),
    };
  }

  private getCheckInCapability(input: {
    schedule: {
      startCheckIn: string;
      endCheckIn: string;
      startCheckOut: string;
      endCheckOut: string;
    };
    currentTime: string;
    holiday: boolean;
    hasPermit: boolean;
    permitLabel: string | null;
    ready: AttendanceCapability;
    unavailable: (reasonCode: string, reason: string) => AttendanceCapability;
  }): AttendanceCapability {
    if (input.holiday) {
      return input.unavailable('holiday', 'Hari ini hari libur sekolah.');
    }
    if (input.hasPermit) {
      return input.unavailable(
        'permit',
        `Anda memiliki catatan ${input.permitLabel ?? 'izin'} pada hari ini.`,
      );
    }
    if (input.currentTime < input.schedule.startCheckIn) {
      return input.unavailable(
        'check_in_not_open',
        `Absensi masuk belum dibuka. Jadwal masuk ${input.schedule.startCheckIn}-${input.schedule.endCheckIn}.`,
      );
    }
    if (input.currentTime > input.schedule.endCheckIn) {
      return input.unavailable(
        'check_in_window_closed',
        input.currentTime < input.schedule.startCheckOut
          ? `Absensi masuk sudah berakhir pukul ${input.schedule.endCheckIn}. Absensi pulang dibuka pukul ${input.schedule.startCheckOut}-${input.schedule.endCheckOut}.`
          : `Absensi masuk sudah berakhir pukul ${input.schedule.endCheckIn}.`,
      );
    }
    return input.ready;
  }

  private getCheckOutCapability(input: {
    hasCheckIn: boolean;
    hasCheckOut: boolean;
    holiday: boolean;
    hasPermit: boolean;
    permitLabel: string | null;
    schedule: {
      startCheckIn: string;
      endCheckIn: string;
      startCheckOut: string;
      endCheckOut: string;
    };
    currentTime: string;
    ready: AttendanceCapability;
    unavailable: (reasonCode: string, reason: string) => AttendanceCapability;
  }): AttendanceCapability {
    if (input.hasCheckOut) {
      return input.unavailable(
        'already_recorded',
        'Absensi pulang hari ini sudah tercatat.',
      );
    }
    if (input.holiday) {
      return input.unavailable('holiday', 'Hari ini hari libur sekolah.');
    }
    if (input.hasPermit) {
      return input.unavailable(
        'permit',
        `Anda memiliki catatan ${input.permitLabel ?? 'izin'} pada hari ini.`,
      );
    }
    if (input.currentTime < input.schedule.startCheckOut) {
      if (
        input.currentTime > input.schedule.endCheckIn &&
        input.currentTime < input.schedule.startCheckOut
      ) {
        return input.unavailable(
          'check_out_not_open',
          `Absensi pulang belum dibuka. Jadwal berikutnya pukul ${input.schedule.startCheckOut}-${input.schedule.endCheckOut}.`,
        );
      }
      return input.unavailable(
        'check_out_not_open',
        `Absensi pulang belum dibuka. Jadwal pulang ${input.schedule.startCheckOut}-${input.schedule.endCheckOut}.`,
      );
    }
    if (input.currentTime > input.schedule.endCheckOut) {
      return input.unavailable(
        'check_out_window_closed',
        `Absensi pulang sudah berakhir pukul ${input.schedule.endCheckOut}.`,
      );
    }
    return input.ready;
  }
}
