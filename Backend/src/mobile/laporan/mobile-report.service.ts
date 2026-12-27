import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import {
  AttendanceEvaluation,
  PermitType,
  Prisma,
  StatusPresensiSiswa,
} from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { resolveAcademicYearForDate } from 'src/sekolah/common/time/academic-year';
import {
  formatDateOnly,
  formatSchoolDate,
  formatSchoolTime,
  getSchoolDateString,
  isSupportedSchoolTimezone,
  normalizeWorkDayName,
  toSchoolDateOnly,
} from 'src/sekolah/common/time/school-timezone';
import {
  isCompleteWorkTime,
  validateWorkTimeWindow,
} from 'src/sekolah/common/time/work-time-window';
import {
  formatAttendanceMoment,
  getAttendanceDateContext,
  getAttendanceSchool,
  MobileAttendanceIdentity,
} from '../absensi/attendance-support';
import {
  EMPLOYEE_REPORT_DETAIL_STATUSES,
  EmployeeReportDetailStatus,
  MobileEmployeeAttendanceReportQueryDto,
  MobileReportDetailsQueryDto,
  MobileReportSummaryQueryDto,
  StudentReportDetailStatus,
} from './dto/mobile-report-query.dto';
import { MobileReportAccessService } from './mobile-report-access.service';
import {
  aggregateClassAttendanceGroups,
  calculateEmployeeAttendanceCounts,
  calculateStudentAttendanceCounts,
  EmployeeAttendanceInput,
} from './mobile-report-calculations';
import { EmployeeAttendanceReportService } from '../../sekolah/laporan_presensi/employee-attendance-report.service';

const STUDENT_STATUS_LABELS: Record<StatusPresensiSiswa, string> = {
  [StatusPresensiSiswa.HADIR]: 'Hadir',
  [StatusPresensiSiswa.SAKIT]: 'Sakit',
  [StatusPresensiSiswa.IZIN]: 'Izin',
  [StatusPresensiSiswa.ALPHA]: 'Alpa',
};

const EMPLOYEE_STATUS_LABELS: Record<EmployeeReportDetailStatus, string> = {
  SUDAH_MASUK: 'Sudah masuk',
  TERLAMBAT: 'Terlambat',
  SAKIT: 'Sakit',
  IZIN: 'Izin',
  BELUM_PRESENSI: 'Belum presensi',
};

type ScheduleRecord = {
  id: number;
  kelas_id: number;
  day: string;
  start_time: string;
  end_time: string;
  subject: { name: string | null };
  kelas: { id: number; name: string | null; level: number | null };
  pegawai: { id: number; name: string | null };
  room: { name: string | null };
  tahunAjaran: {
    id: number;
    name: string | null;
    start_date: Date;
    end_date: Date;
  } | null;
};

@Injectable()
export class MobileReportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: MobileReportAccessService,
    private readonly employeeReports: EmployeeAttendanceReportService,
  ) {}

  async getSummary(
    identity: MobileAttendanceIdentity,
    query: MobileReportSummaryQueryDto,
    now: Date = new Date(),
  ) {
    try {
      await this.access.assertCanViewReports(identity);
      return await this.prisma.$transaction(
        (tx) => this.buildSummarySnapshot(identity, query, now, tx),
        {
          isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
          maxWait: 5_000,
          timeout: 15_000,
        },
      );
    } catch (error) {
      this.throwSafeError(error, 'Laporan sekolah belum dapat dimuat.');
    }
  }

  private async buildSummarySnapshot(
    identity: MobileAttendanceIdentity,
    query: MobileReportSummaryQueryDto,
    now: Date,
    tx: Prisma.TransactionClient,
  ) {
    const db = tx as unknown as PrismaService;
    const school = await getAttendanceSchool(db, identity);
    const dateContext = getAttendanceDateContext(school.timezone, now);
    const dateOnly = toSchoolDateOnly(dateContext.date);
    const yearContext = await resolveAcademicYearForDate(
      db,
      identity.sekolah_id,
      dateContext.date,
      school.timezone,
    );

    const [
      activeStudents,
      activeEmployees,
      classes,
      schedules,
      activeStudentByClass,
      employeeSnapshot,
      workDay,
      oneTimeHoliday,
      annualHoliday,
    ] = await Promise.all([
      db.siswa.count({
        where: {
          sekolah_id: identity.sekolah_id,
          status: 'aktif',
        },
      }),
      db.pegawai.count({
        where: {
          sekolah_id: identity.sekolah_id,
          status_aktif: 'aktif',
        },
      }),
      db.kelas.findMany({
        where: { sekolah_id: identity.sekolah_id },
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        select: { id: true, name: true, level: true },
      }),
      yearContext.academic_year
        ? db.subjectSchedule.findMany({
            where: {
              sekolah_id: identity.sekolah_id,
              tahun_ajaran_id: yearContext.academic_year.id,
              day: dateContext.scheduleDay,
              kelas: { sekolah_id: identity.sekolah_id },
              subject: { sekolah_id: identity.sekolah_id },
              room: { sekolah_id: identity.sekolah_id },
              pegawai: {
                sekolah_id: identity.sekolah_id,
                status_aktif: 'aktif',
              },
            },
            orderBy: [{ start_time: 'asc' }, { id: 'asc' }],
            select: {
              id: true,
              kelas_id: true,
              day: true,
              start_time: true,
              end_time: true,
              subject: { select: { name: true } },
              kelas: { select: { id: true, name: true, level: true } },
              pegawai: { select: { id: true, name: true } },
              room: { select: { name: true } },
              tahunAjaran: {
                select: {
                  id: true,
                  name: true,
                  start_date: true,
                  end_date: true,
                },
              },
            },
          })
        : Promise.resolve([] as ScheduleRecord[]),
      db.siswa.groupBy({
        by: ['kelas_id'],
        where: {
          sekolah_id: identity.sekolah_id,
          status: 'aktif',
          kelas_id: { not: null },
        },
        _count: { _all: true },
      }),
      this.loadEmployeeSnapshot(identity, dateOnly, db),
      this.resolveWorkSchedule(identity.sekolah_id, dateContext.weekday, db),
      db.oneTimeHolliday.findFirst({
        where: {
          sekolah_id: identity.sekolah_id,
          holiday: dateOnly,
        },
        orderBy: { id: 'desc' },
        select: { id: true, desc: true },
      }),
      db.annualHolliday.findFirst({
        where: {
          sekolah_id: identity.sekolah_id,
          day: Number(dateContext.date.slice(8, 10)),
          month: Number(dateContext.date.slice(5, 7)),
        },
        orderBy: { id: 'desc' },
        select: { id: true, desc: true },
      }),
    ]);

    const activeStudentCounts = new Map<number, number>();
    for (const row of activeStudentByClass) {
      if (row.kelas_id !== null) {
        activeStudentCounts.set(row.kelas_id, row._count._all);
      }
    }

    const schedulesByClass = new Map<number, ScheduleRecord[]>();
    for (const schedule of schedules) {
      const list = schedulesByClass.get(schedule.kelas_id) ?? [];
      list.push(schedule);
      schedulesByClass.set(schedule.kelas_id, list);
    }
    for (const list of schedulesByClass.values()) {
      list.sort(
        (a, b) => a.start_time.localeCompare(b.start_time) || a.id - b.id,
      );
    }

    const classOptions = classes.filter((kelas) =>
      schedulesByClass.has(kelas.id),
    );
    const selectedClass = this.resolveSelectedClass(
      classes,
      schedulesByClass,
      query.kelas_id,
    );
    const selectedSchedule = this.resolveSelectedSchedule(
      schedulesByClass.get(selectedClass?.id ?? -1) ?? [],
      query.subject_schedule_id,
    );
    const selectedCounts = selectedSchedule
      ? await this.loadStudentCounts(
          identity.sekolah_id,
          selectedClass!.id,
          selectedSchedule.id,
          dateOnly,
          db,
        )
      : null;

    const deterministicSchedules = classes
      .map((kelas) => schedulesByClass.get(kelas.id)?.[0])
      .filter((value): value is ScheduleRecord => value != null);
    const classAttendanceRows = deterministicSchedules.length
      ? await db.presensiSiswa.findMany({
          where: {
            sekolah_id: identity.sekolah_id,
            presensi_date: dateOnly,
            subject_schedule_id: {
              in: deterministicSchedules.map((schedule) => schedule.id),
            },
            siswa: {
              sekolah_id: identity.sekolah_id,
              status: 'aktif',
            },
            subjectSchedule: {
              sekolah_id: identity.sekolah_id,
            },
          },
          select: {
            subject_schedule_id: true,
            status: true,
            siswa: { select: { kelas_id: true } },
            subjectSchedule: { select: { kelas_id: true } },
          },
        })
      : [];
    const classStatusGroups =
      aggregateClassAttendanceGroups(classAttendanceRows);
    const classStatusBySchedule = new Map<
      number,
      Array<{ status: StatusPresensiSiswa; count: number }>
    >();
    for (const row of classStatusGroups) {
      const list = classStatusBySchedule.get(row.subject_schedule_id) ?? [];
      list.push({
        status: row.status,
        count: row.count,
      });
      classStatusBySchedule.set(row.subject_schedule_id, list);
    }

    const holiday = oneTimeHoliday
      ? {
          type: 'one_time',
          description: oneTimeHoliday.desc,
        }
      : annualHoliday
        ? {
            type: 'annual',
            description: annualHoliday.desc,
          }
        : null;
    const employeeAttendance = this.buildEmployeeAttendance(
      employeeSnapshot,
      workDay,
      holiday,
      dateContext.time,
    );

    return {
      server_time: now.toISOString(),
      timezone: school.timezone,
      date: dateContext.date,
      date_label: formatSchoolDate(now, school.timezone),
      weekday: dateContext.weekdayName,
      updated_at: now.toISOString(),
      updated_at_display: `${dateContext.date} ${dateContext.time} ${school.timezone}`,
      school: {
        uuid: school.uuid,
        name: school.name,
      },
      academic_year: yearContext.academic_year,
      summary: {
        students_active: activeStudents,
        employees_active: activeEmployees,
        classes: classes.length,
        classes_label: 'Kelas',
      },
      student_attendance: {
        general_daily: {
          available: false,
          reason_code: 'general_transaction_unavailable',
          message: 'Kehadiran harian dari absensi umum belum tersedia.',
        },
        subjects: {
          available: schedules.length > 0,
          reason_code: !yearContext.academic_year
            ? 'academic_year_unavailable'
            : schedules.length === 0
              ? 'schedule_unavailable'
              : null,
          message: !yearContext.academic_year
            ? 'Tahun ajaran berjalan belum tersedia.'
            : schedules.length === 0
              ? 'Belum ada jadwal mata pelajaran hari ini.'
              : null,
          classes: classOptions.map((kelas) => ({
            id: kelas.id,
            name: kelas.name,
            level: kelas.level,
            schedules: (schedulesByClass.get(kelas.id) ?? []).map((schedule) =>
              this.scheduleIdentity(schedule),
            ),
          })),
          selected_class: selectedClass
            ? {
                id: selectedClass.id,
                name: selectedClass.name,
                level: selectedClass.level,
              }
            : null,
          selected_schedule: selectedSchedule
            ? this.scheduleIdentity(selectedSchedule)
            : null,
          selected_counts: selectedCounts,
          class_summaries: classes.map((kelas) => {
            const schedule = schedulesByClass.get(kelas.id)?.[0] ?? null;
            const studentTotal = activeStudentCounts.get(kelas.id) ?? 0;
            const counts = schedule
              ? calculateStudentAttendanceCounts(
                  studentTotal,
                  classStatusBySchedule.get(schedule.id) ?? [],
                )
              : null;
            return {
              kelas: {
                id: kelas.id,
                name: kelas.name,
                level: kelas.level,
              },
              students_active: studentTotal,
              schedule: schedule ? this.scheduleIdentity(schedule) : null,
              counts,
              availability:
                schedule == null
                  ? {
                      available: false,
                      reason_code: !yearContext.academic_year
                        ? 'academic_year_unavailable'
                        : 'schedule_unavailable',
                      message: !yearContext.academic_year
                        ? 'Tahun ajaran berjalan belum tersedia.'
                        : 'Tidak ada jadwal mata pelajaran hari ini untuk kelas ini.',
                    }
                  : null,
            };
          }),
        },
      },
      employee_attendance: {
        ...employeeAttendance,
        late_included_in_present: true,
      },
      attention: this.buildAttention(
        classes,
        schedulesByClass,
        activeStudentCounts,
        classStatusBySchedule,
        employeeSnapshot,
        employeeAttendance.obligation_available,
      ),
    };
  }

  async getDetails(
    identity: MobileAttendanceIdentity,
    query: MobileReportDetailsQueryDto,
    now: Date = new Date(),
  ) {
    try {
      await this.access.assertCanViewReports(identity);
      const school = await getAttendanceSchool(this.prisma, identity);
      const dateContext = getAttendanceDateContext(school.timezone, now);
      const dateOnly = toSchoolDateOnly(dateContext.date);

      if (query.jenis === 'siswa') {
        return await this.getStudentDetails(
          identity,
          school.timezone,
          dateContext,
          dateOnly,
          query,
        );
      }
      return await this.getEmployeeDetails(
        identity,
        school.timezone,
        dateContext,
        dateOnly,
        query,
      );
    } catch (error) {
      this.throwSafeError(error, 'Rincian laporan belum dapat dimuat.');
    }
  }

  async getEmployeeAttendanceOptions(identity: MobileAttendanceIdentity) {
    await this.access.assertCanViewReports(identity);
    return this.employeeReports.getEmployeeAttendanceOptions(identity);
  }

  async getEmployeeAttendanceReport(
    identity: MobileAttendanceIdentity,
    query: MobileEmployeeAttendanceReportQueryDto,
    now: Date = new Date(),
  ) {
    await this.access.assertCanViewReports(identity);
    return this.employeeReports.getEmployeeAttendanceReport(
      identity,
      query,
      now,
    );
  }

  private async getStudentDetails(
    identity: MobileAttendanceIdentity,
    timezone: string,
    dateContext: ReturnType<typeof getAttendanceDateContext>,
    dateOnly: Date,
    query: MobileReportDetailsQueryDto,
  ) {
    if (
      !query.kelas_id ||
      !query.subject_schedule_id ||
      (!Object.values(StatusPresensiSiswa).includes(
        query.status as StatusPresensiSiswa,
      ) &&
        query.status !== 'BELUM_DIABSEN')
    ) {
      throw new BadRequestException(
        'Kelas, jadwal, dan status siswa wajib valid.',
      );
    }
    const yearContext = await resolveAcademicYearForDate(
      this.prisma,
      identity.sekolah_id,
      dateContext.date,
      timezone,
    );
    if (!yearContext.academic_year) {
      throw new BadRequestException('Tahun ajaran berjalan belum tersedia.');
    }
    const schedule = await this.prisma.subjectSchedule.findFirst({
      where: {
        id: query.subject_schedule_id,
        sekolah_id: identity.sekolah_id,
        tahun_ajaran_id: yearContext.academic_year.id,
        kelas_id: query.kelas_id,
        day: dateContext.scheduleDay,
        kelas: { sekolah_id: identity.sekolah_id },
        subject: { sekolah_id: identity.sekolah_id },
        room: { sekolah_id: identity.sekolah_id },
        pegawai: {
          sekolah_id: identity.sekolah_id,
          status_aktif: 'aktif',
        },
      },
      select: {
        id: true,
        kelas_id: true,
        day: true,
        start_time: true,
        end_time: true,
        subject: { select: { name: true } },
        kelas: { select: { id: true, name: true, level: true } },
        pegawai: { select: { id: true, name: true } },
        room: { select: { name: true } },
        tahunAjaran: {
          select: {
            id: true,
            name: true,
            start_date: true,
            end_date: true,
          },
        },
      },
    });
    if (!schedule) {
      throw new NotFoundException(
        'Jadwal laporan tidak tersedia pada sekolah sesi.',
      );
    }

    const page = query.page;
    const limit = query.limit;
    const studentWhere: Prisma.SiswaWhereInput = {
      sekolah_id: identity.sekolah_id,
      kelas_id: schedule.kelas_id,
      status: 'aktif',
    };
    const attendanceWhere: Prisma.PresensiSiswaWhereInput = {
      sekolah_id: identity.sekolah_id,
      subject_schedule_id: schedule.id,
      presensi_date: dateOnly,
    };
    const where: Prisma.SiswaWhereInput =
      query.status === 'BELUM_DIABSEN'
        ? {
            ...studentWhere,
            presensiSiswa: { none: attendanceWhere },
          }
        : {
            ...studentWhere,
            presensiSiswa: {
              some: {
                ...attendanceWhere,
                status: query.status as StatusPresensiSiswa,
              },
            },
          };
    const [items, total] = await Promise.all([
      this.prisma.siswa.findMany({
        where,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          name: true,
          nis: true,
          presensiSiswa: {
            where: attendanceWhere,
            take: 1,
            select: {
              status: true,
              note: true,
              updated_at: true,
            },
          },
        },
      }),
      this.prisma.siswa.count({ where }),
    ]);

    return {
      jenis: 'siswa',
      status: query.status,
      status_label:
        query.status === 'BELUM_DIABSEN'
          ? 'Belum diabsen'
          : STUDENT_STATUS_LABELS[query.status as StatusPresensiSiswa],
      date: dateContext.date,
      timezone,
      kelas: schedule.kelas,
      subject_schedule: this.scheduleIdentity(schedule),
      items: items.map((student) => {
        const attendance = student.presensiSiswa[0] ?? null;
        return {
          id: student.id,
          name: student.name,
          nis: student.nis,
          kelas: schedule.kelas,
          status: attendance?.status ?? null,
          status_label: attendance
            ? STUDENT_STATUS_LABELS[attendance.status]
            : 'Belum diabsen',
          note: attendance?.note ?? null,
          updated_at: attendance?.updated_at.toISOString() ?? null,
          updated_at_display: attendance?.updated_at
            ? `${dateContext.date} ${formatSchoolTime(
                attendance.updated_at,
                timezone,
              )}`
            : null,
        };
      }),
      total,
      page,
      limit,
    };
  }

  private async getEmployeeDetails(
    identity: MobileAttendanceIdentity,
    timezone: string,
    dateContext: ReturnType<typeof getAttendanceDateContext>,
    dateOnly: Date,
    query: MobileReportDetailsQueryDto,
  ) {
    if (
      !(EMPLOYEE_REPORT_DETAIL_STATUSES as readonly string[]).includes(
        query.status,
      )
    ) {
      throw new BadRequestException(
        'Status pegawai harus salah satu kategori laporan yang tersedia.',
      );
    }
    const status = query.status as EmployeeReportDetailStatus;
    const workDay = await this.resolveWorkSchedule(
      identity.sekolah_id,
      dateContext.weekday,
    );
    const [oneTimeHoliday, annualHoliday] = await Promise.all([
      this.prisma.oneTimeHolliday.findFirst({
        where: {
          sekolah_id: identity.sekolah_id,
          holiday: dateOnly,
        },
        orderBy: { id: 'desc' },
        select: { id: true },
      }),
      this.prisma.annualHolliday.findFirst({
        where: {
          sekolah_id: identity.sekolah_id,
          day: Number(dateContext.date.slice(8, 10)),
          month: Number(dateContext.date.slice(5, 7)),
        },
        orderBy: { id: 'desc' },
        select: { id: true },
      }),
    ]);
    const holiday = oneTimeHoliday != null || annualHoliday != null;
    const obligationAvailable =
      !holiday && workDay != null && isCompleteWorkTime(workDay);
    if (status === 'BELUM_PRESENSI' && !obligationAvailable) {
      throw new BadRequestException(
        'Jadwal presensi belum dapat menentukan pegawai yang wajib hadir.',
      );
    }

    const attendanceDateWhere = {
      sekolah_id: identity.sekolah_id,
      presensi_date: dateOnly,
      check_in_time: { not: null },
    } satisfies Prisma.PresensiWhereInput;
    const permitWhere = {
      sekolah_id: identity.sekolah_id,
      start_permit_date: { lte: dateOnly },
      end_permit_date: { gte: dateOnly },
    } satisfies Prisma.PermitWhereInput;
    const where: Prisma.PegawaiWhereInput = {
      sekolah_id: identity.sekolah_id,
      status_aktif: 'aktif',
      jabatanSekolah: { sekolah_id: identity.sekolah_id },
    };
    if (status === 'SUDAH_MASUK' || status === 'TERLAMBAT') {
      where.presensi = {
        some: {
          ...attendanceDateWhere,
          ...(status === 'TERLAMBAT'
            ? { attendance_evaluation: AttendanceEvaluation.LATE }
            : {}),
        },
      };
    } else if (status === 'SAKIT' || status === 'IZIN') {
      where.presensi = { none: attendanceDateWhere };
      where.permit = {
        some: {
          ...permitWhere,
          type:
            status === 'SAKIT'
              ? PermitType.sakit
              : {
                  in: [
                    PermitType.izin,
                    PermitType.dinas_luar,
                    PermitType.cuti_hamil,
                  ],
                },
        },
      };
    } else {
      where.presensi = { none: attendanceDateWhere };
      where.permit = { none: permitWhere };
    }

    const page = query.page;
    const limit = query.limit;
    const [items, total] = await Promise.all([
      this.prisma.pegawai.findMany({
        where,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          name: true,
          nip: true,
          jabatanSekolah: { select: { name: true } },
          presensi: {
            where: attendanceDateWhere,
            take: 1,
            select: {
              check_in_time: true,
              attendance_evaluation: true,
              evaluation_timezone_snapshot: true,
            },
          },
          permit: {
            where: permitWhere,
            orderBy: [{ start_permit_date: 'desc' }, { id: 'desc' }],
            take: 1,
            select: {
              type: true,
              start_permit_date: true,
              end_permit_date: true,
            },
          },
        },
      }),
      this.prisma.pegawai.count({ where }),
    ]);

    return {
      jenis: 'pegawai',
      status,
      status_label: EMPLOYEE_STATUS_LABELS[status],
      date: dateContext.date,
      timezone,
      work_schedule: workDay
        ? {
            work_time_id: workDay.id,
            start_check_in: workDay.start_check_in,
            end_check_in: workDay.end_check_in,
            scheduled_start_time: workDay.scheduled_start_time,
            late_tolerance_minutes: workDay.late_tolerance_minutes,
          }
        : null,
      items: items.map((employee) => {
        const attendance = employee.presensi[0] ?? null;
        const permit = employee.permit[0] ?? null;
        return {
          id: employee.id,
          name: employee.name,
          nip: employee.nip,
          jabatan: employee.jabatanSekolah.name,
          status,
          status_label: EMPLOYEE_STATUS_LABELS[status],
          check_in_time: attendance?.check_in_time?.toISOString() ?? null,
          check_in_time_display: formatAttendanceMoment(
            attendance?.check_in_time ?? null,
            attendance?.evaluation_timezone_snapshot,
            timezone,
          )?.display_time,
          attendance_evaluation: attendance?.attendance_evaluation ?? null,
          permit: permit
            ? {
                type: permit.type,
                start_date: formatDateOnly(permit.start_permit_date),
                end_date: formatDateOnly(permit.end_permit_date),
              }
            : null,
        };
      }),
      total,
      page,
      limit,
    };
  }

  private async loadEmployeeSnapshot(
    identity: MobileAttendanceIdentity,
    dateOnly: Date,
    db: PrismaService = this.prisma,
  ) {
    const employees = await db.pegawai.findMany({
      where: {
        sekolah_id: identity.sekolah_id,
        status_aktif: 'aktif',
        jabatanSekolah: { sekolah_id: identity.sekolah_id },
      },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        name: true,
        jabatanSekolah: { select: { name: true } },
        presensi: {
          where: {
            sekolah_id: identity.sekolah_id,
            presensi_date: dateOnly,
            check_in_time: { not: null },
          },
          take: 1,
          select: {
            check_in_time: true,
            attendance_evaluation: true,
            evaluation_timezone_snapshot: true,
          },
        },
        permit: {
          where: {
            sekolah_id: identity.sekolah_id,
            start_permit_date: { lte: dateOnly },
            end_permit_date: { gte: dateOnly },
          },
          orderBy: [{ start_permit_date: 'desc' }, { id: 'desc' }],
          take: 1,
          select: { type: true },
        },
      },
    });
    return employees;
  }

  private buildEmployeeAttendance(
    employees: Awaited<ReturnType<MobileReportService['loadEmployeeSnapshot']>>,
    workDay: {
      id: number;
      start_check_in: string | null;
      end_check_in: string | null;
      start_check_out: string | null;
      end_check_out: string | null;
      scheduled_start_time: string | null;
      late_tolerance_minutes: number;
    } | null,
    holiday: { type: string; description: string | null } | null,
    currentTime: string,
  ) {
    const windowValidation = workDay ? validateWorkTimeWindow(workDay) : null;
    const calendarAvailable =
      !holiday && workDay != null && isCompleteWorkTime(workDay);
    const input: EmployeeAttendanceInput[] = employees.map((employee) => {
      const attendance = employee.presensi[0] ?? null;
      const permit = employee.permit[0] ?? null;
      return {
        id: employee.id,
        check_in_time: attendance?.check_in_time ?? null,
        attendance_evaluation: attendance?.attendance_evaluation ?? null,
        permit_type:
          permit?.type === PermitType.sakit ? 'sakit' : permit ? 'izin' : null,
      };
    });
    const counts = calculateEmployeeAttendanceCounts(input, calendarAvailable);
    const fillingOpen =
      calendarAvailable &&
      workDay.end_check_in != null &&
      currentTime <= workDay.end_check_in;

    const missingEmployees = calendarAvailable
      ? employees
          .filter((employee) => {
            const attendance = employee.presensi[0];
            const permit = employee.permit[0];
            return (
              !attendance?.check_in_time &&
              !permit &&
              employee.presensi.length === 0
            );
          })
          .slice(0, 20)
          .map((employee) => ({
            id: employee.id,
            name: employee.name,
            jabatan: employee.jabatanSekolah.name,
          }))
      : [];

    return {
      availability: holiday
        ? {
            available: false,
            reason_code: 'holiday',
            message: 'Hari ini hari libur sekolah.',
          }
        : workDay == null
          ? {
              available: false,
              reason_code: 'schedule_unavailable',
              message: 'Jadwal presensi hari ini belum tersedia.',
            }
          : !calendarAvailable
            ? {
                available: false,
                reason_code:
                  windowValidation?.reasonCode ?? 'schedule_incomplete',
                message:
                  windowValidation?.message ??
                  'Jam presensi wajib belum lengkap sehingga kewajiban hadir belum dapat ditentukan.',
              }
            : {
                available: true,
                reason_code: null,
                message: fillingOpen
                  ? 'Batas pengisian presensi belum berakhir.'
                  : 'Batas pengisian presensi telah berakhir.',
              },
      holiday,
      work_schedule: workDay
        ? {
            work_time_id: workDay.id,
            start_check_in: workDay.start_check_in,
            end_check_in: workDay.end_check_in,
            start_check_out: workDay.start_check_out,
            end_check_out: workDay.end_check_out,
            scheduled_start_time: workDay.scheduled_start_time,
            late_tolerance_minutes: workDay.late_tolerance_minutes,
          }
        : null,
      obligation_available: calendarAvailable,
      attention_label: fillingOpen ? 'Belum diisi' : 'Belum presensi',
      counts,
      missing_employees: missingEmployees,
    };
  }

  private buildAttention(
    classes: Array<{ id: number; name: string | null; level: number | null }>,
    schedulesByClass: Map<number, ScheduleRecord[]>,
    activeStudentCounts: Map<number, number>,
    classStatusBySchedule: Map<
      number,
      Array<{ status: StatusPresensiSiswa; count: number }>
    >,
    employeeSnapshot: Awaited<
      ReturnType<MobileReportService['loadEmployeeSnapshot']>
    >,
    employeeObligationAvailable: boolean,
  ) {
    const incompleteClasses = classes
      .map((kelas) => {
        const schedule = schedulesByClass.get(kelas.id)?.[0];
        if (!schedule) return null;
        const counts = calculateStudentAttendanceCounts(
          activeStudentCounts.get(kelas.id) ?? 0,
          classStatusBySchedule.get(schedule.id) ?? [],
        );
        return counts.belum_diabsen > 0
          ? {
              kelas,
              schedule: this.scheduleIdentity(schedule),
              belum_diabsen: counts.belum_diabsen,
            }
          : null;
      })
      .filter(
        (
          value,
        ): value is {
          kelas: { id: number; name: string | null; level: number | null };
          schedule: ReturnType<MobileReportService['scheduleIdentity']>;
          belum_diabsen: number;
        } => value != null,
      );
    const missingEmployees = employeeObligationAvailable
      ? employeeSnapshot
          .filter((employee) => {
            const attendance = employee.presensi[0];
            return (
              !attendance?.check_in_time &&
              employee.permit.length === 0 &&
              employee.presensi.length === 0
            );
          })
          .map((employee) => ({
            id: employee.id,
            name: employee.name,
            jabatan: employee.jabatanSekolah.name,
          }))
      : [];

    return {
      classes: incompleteClasses.slice(0, 20),
      classes_total: incompleteClasses.length,
      employees: missingEmployees.slice(0, 20),
      employees_total: missingEmployees.length,
    };
  }

  private async loadStudentCounts(
    sekolahId: number,
    kelasId: number,
    scheduleId: number,
    dateOnly: Date,
    db: PrismaService = this.prisma,
  ) {
    const [studentTotal, groups] = await Promise.all([
      db.siswa.count({
        where: {
          sekolah_id: sekolahId,
          kelas_id: kelasId,
          status: 'aktif',
        },
      }),
      db.presensiSiswa.groupBy({
        by: ['status'],
        where: {
          sekolah_id: sekolahId,
          subject_schedule_id: scheduleId,
          presensi_date: dateOnly,
          siswa: {
            sekolah_id: sekolahId,
            kelas_id: kelasId,
            status: 'aktif',
          },
        },
        _count: { _all: true },
      }),
    ]);

    return calculateStudentAttendanceCounts(
      studentTotal,
      groups.map((row) => ({
        status: row.status,
        count: row._count._all,
      })),
    );
  }

  private resolveSelectedClass<
    T extends { id: number; name: string | null; level: number | null },
  >(
    classes: T[],
    schedulesByClass: Map<number, ScheduleRecord[]>,
    requestedClassId: number | undefined,
  ): T | null {
    if (requestedClassId !== undefined) {
      const requested = classes.find((kelas) => kelas.id === requestedClassId);
      if (!requested) {
        throw new NotFoundException('Kelas tidak ditemukan pada sekolah ini.');
      }
      return requested;
    }
    return (
      classes.find(
        (kelas) => (schedulesByClass.get(kelas.id)?.length ?? 0) > 0,
      ) ??
      classes[0] ??
      null
    );
  }

  private resolveSelectedSchedule(
    schedules: ScheduleRecord[],
    requestedScheduleId: number | undefined,
  ): ScheduleRecord | null {
    if (requestedScheduleId !== undefined) {
      const requested = schedules.find(
        (schedule) => schedule.id === requestedScheduleId,
      );
      if (!requested) {
        throw new NotFoundException(
          'Jadwal tidak tersedia untuk kelas, tanggal, dan sekolah ini.',
        );
      }
      return requested;
    }
    return schedules[0] ?? null;
  }

  private async resolveWorkSchedule(
    sekolahId: number,
    weekday: string,
    db: PrismaService = this.prisma,
  ): Promise<{
    id: number;
    start_check_in: string | null;
    end_check_in: string | null;
    start_check_out: string | null;
    end_check_out: string | null;
    scheduled_start_time: string | null;
    late_tolerance_minutes: number;
  } | null> {
    const workDays = await db.workDay.findMany({
      orderBy: { id: 'asc' },
      select: { id: true, name: true },
    });
    const workDay = workDays.find(
      (day) => normalizeWorkDayName(day.name) === weekday,
    );
    if (!workDay) return null;
    return db.workTime.findUnique({
      where: {
        sekolah_id_work_day_id: {
          sekolah_id: sekolahId,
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
    });
  }

  private scheduleIdentity(schedule: ScheduleRecord) {
    return {
      id: schedule.id,
      kelas_id: schedule.kelas_id,
      day: schedule.day,
      start_time: schedule.start_time,
      end_time: schedule.end_time,
      subject_name: schedule.subject.name,
      kelas: schedule.kelas,
      pegawai: schedule.pegawai,
      room_name: schedule.room.name,
      tahun_ajaran: schedule.tahunAjaran
        ? {
            id: schedule.tahunAjaran.id,
            name: schedule.tahunAjaran.name,
            start_date: formatDateOnly(schedule.tahunAjaran.start_date),
            end_date: formatDateOnly(schedule.tahunAjaran.end_date),
          }
        : null,
      label: `${schedule.subject.name ?? 'Mata pelajaran'} • ${
        schedule.kelas.name ?? 'Kelas'
      } • ${schedule.start_time}–${schedule.end_time}`,
    };
  }

  private throwSafeError(error: unknown, message: string): never {
    if (error instanceof HttpException) throw error;
    throw new InternalServerErrorException(message);
  }
}
