import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { AttendanceEvaluation, PermitType, Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  formatDateOnly,
  formatSchoolDate,
  formatSchoolTime,
  getSchoolDateString,
  getSchoolWeekdayIndex,
  getSchoolWeekdayName,
  isSupportedSchoolTimezone,
  normalizeWorkDayName,
  parseSchoolDate,
  schoolDateTimeToInstant,
  toSchoolDateOnly,
} from '../common/time/school-timezone';
import { isCompleteWorkTime } from '../common/time/work-time-window';
import { EmployeeAttendanceReportQueryDto } from './dto/employee-attendance-report.dto';
import {
  addEmployeeAttendanceStatusToRecap,
  createEmptyEmployeeAttendanceRecap,
  EmployeeAttendanceDailyStatus,
  EmployeeAttendanceRecap,
  EmployeeAttendanceReportFilterStatus,
  EmployeeAttendanceReportStatus,
  mergeEmployeeAttendanceRecaps,
  resolveEmployeeAttendanceDailyStatus,
  resolvePermitTypeForDate,
} from './employee-attendance-calculations';
const EMPLOYEE_ATTENDANCE_REPORT_STATUS_LABELS: Record<
  EmployeeAttendanceDailyStatus,
  string
> = {
  hadir: 'Hadir',
  izin: 'Izin',
  dinas_luar: 'Dinas Luar',
  sakit: 'Sakit',
  cuti_hamil: 'Cuti Hamil',
  tk: 'Tanpa Keterangan',
  belum_dapat_ditentukan: 'Belum dapat ditentukan',
};

export interface EmployeeReportSchoolIdentity {
  sekolah_id: number;
  sekolah_uuid: string;
}
@Injectable()
export class EmployeeAttendanceReportService {
  constructor(private readonly prisma: PrismaService) {}
  async getEmployeeAttendanceOptions(identity: EmployeeReportSchoolIdentity) {
    try {
      const school = await this.prisma.sekolah.findFirst({
        where: { id: identity.sekolah_id, uuid: identity.sekolah_uuid },
        select: { uuid: true, name: true, timezone: true },
      });
      if (!school)
        throw new NotFoundException('Sekolah pada sesi tidak ditemukan.');
      if (!isSupportedSchoolTimezone(school.timezone))
        throw new BadRequestException('Zona waktu sekolah tidak valid.');
      const employees = await this.prisma.pegawai.findMany({
        where: {
          sekolah_id: identity.sekolah_id,
          status_aktif: 'aktif',
          jabatanSekolah: { sekolah_id: identity.sekolah_id },
        },
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          name: true,
          nip: true,
          status_pegawai: true,
          jabatanSekolah: { select: { name: true } },
        },
      });

      return {
        school: {
          uuid: school.uuid,
          name: school.name,
          timezone: school.timezone,
          today: getSchoolDateString(new Date(), school.timezone),
        },
        employees: employees.map((employee) => ({
          id: employee.id,
          name: employee.name,
          nip: employee.nip,
          jabatan: employee.jabatanSekolah.name,
          status_pegawai: employee.status_pegawai.toUpperCase(),
        })),
      };
    } catch (error) {
      this.throwSafeError(error, 'Pilihan pegawai laporan belum dapat dimuat.');
    }
  }

  async getEmployeeAttendanceReport(
    identity: EmployeeReportSchoolIdentity,
    query: EmployeeAttendanceReportQueryDto,
    now: Date = new Date(),
  ) {
    try {
      return await this.prisma.$transaction(
        (tx) => this.buildEmployeeAttendanceReport(identity, query, now, tx),
        {
          isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
          maxWait: 5_000,
          timeout: 20_000,
        },
      );
    } catch (error) {
      this.throwSafeError(error, 'Laporan absensi pegawai belum dapat dibuat.');
    }
  }

  private async buildEmployeeAttendanceReport(
    identity: EmployeeReportSchoolIdentity,
    query: EmployeeAttendanceReportQueryDto,
    now: Date,
    tx: Prisma.TransactionClient,
  ) {
    const db = tx as unknown as PrismaService;
    let startDate: Date;
    let endDate: Date;
    try {
      parseSchoolDate(query.tanggal_mulai);
      parseSchoolDate(query.tanggal_selesai);
      startDate = toSchoolDateOnly(query.tanggal_mulai);
      endDate = toSchoolDateOnly(query.tanggal_selesai);
    } catch {
      throw new BadRequestException('Rentang tanggal laporan tidak valid.');
    }
    if (startDate.getTime() > endDate.getTime()) {
      throw new BadRequestException(
        'Tanggal mulai tidak boleh melewati tanggal selesai.',
      );
    }
    const calendarDays =
      Math.floor((endDate.getTime() - startDate.getTime()) / 86_400_000) + 1;
    if (calendarDays > 366) {
      throw new BadRequestException(
        'Rentang laporan maksimal 366 hari agar seluruh hasil tetap dapat dicetak.',
      );
    }

    const school = await db.sekolah.findFirst({
      where: {
        id: identity.sekolah_id,
        uuid: identity.sekolah_uuid,
      },
      select: {
        id: true,
        uuid: true,
        name: true,
        alamat: true,
        kabupaten_kota: true,
        logo: true,
        timezone: true,
        meta: true,
      },
    });
    if (!school) {
      throw new NotFoundException('Sekolah pada sesi tidak ditemukan.');
    }
    if (!isSupportedSchoolTimezone(school.timezone)) {
      throw new BadRequestException(
        'Zona waktu sekolah tidak valid. Hubungi administrator sekolah.',
      );
    }

    const dateContext = {
      date: getSchoolDateString(now, school.timezone),
      time: formatSchoolTime(now, school.timezone),
    };
    const todayDate = dateContext.date;
    if (query.tanggal_selesai > todayDate) {
      throw new BadRequestException(
        'Tanggal selesai tidak boleh melewati hari ini menurut waktu sekolah.',
      );
    }

    const employeeVisibleUntil = new Date(endDate.getTime() + 86_400_000);
    const employeeWhere: Prisma.PegawaiWhereInput = {
      sekolah_id: identity.sekolah_id,
      status_aktif: 'aktif',
      created_at: { lt: employeeVisibleUntil },
      jabatanSekolah: { sekolah_id: identity.sekolah_id },
    };
    if (query.pegawai_id !== undefined) {
      employeeWhere.id = query.pegawai_id;
    }

    const principalWhere = {
      sekolah_id: identity.sekolah_id,
      status_aktif: 'aktif',
      jabatanSekolah: {
        sekolah_id: identity.sekolah_id,
        name: { equals: 'Kepala Sekolah', mode: 'insensitive' as const },
      },
    } satisfies Prisma.PegawaiWhereInput;
    const attendanceWhere: Prisma.PresensiWhereInput = {
      sekolah_id: identity.sekolah_id,
      presensi_date: { gte: startDate, lte: endDate },
      pegawai: employeeWhere,
    };
    const permitWhere: Prisma.PermitWhereInput = {
      sekolah_id: identity.sekolah_id,
      start_permit_date: { lte: endDate },
      end_permit_date: { gte: startDate },
      pegawai: employeeWhere,
    };

    const [
      principal,
      employees,
      attendances,
      permits,
      workDays,
      workTimes,
      oneTimeHolidays,
      annualHolidays,
    ] = await Promise.all([
      db.pegawai.findFirst({
        where: principalWhere,
        orderBy: [{ id: 'asc' }],
        select: {
          name: true,
          nip: true,
          jabatanSekolah: { select: { name: true } },
        },
      }),
      db.pegawai.findMany({
        where: employeeWhere,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          name: true,
          nip: true,
          status_pegawai: true,
          created_at: true,
          jabatanSekolah: { select: { name: true } },
        },
      }),
      db.presensi.findMany({
        where: attendanceWhere,
        orderBy: [{ presensi_date: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          pegawai_id: true,
          presensi_date: true,
          check_in_time: true,
          check_out_time: true,
          attendance_evaluation: true,
          evaluation_reason: true,
          evaluation_timezone_snapshot: true,
        },
      }),
      db.permit.findMany({
        where: permitWhere,
        orderBy: [{ start_permit_date: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          pegawai_id: true,
          start_permit_date: true,
          end_permit_date: true,
          type: true,
        },
      }),
      db.workDay.findMany({
        orderBy: { id: 'asc' },
        select: { id: true, name: true },
      }),
      db.workTime.findMany({
        where: { sekolah_id: identity.sekolah_id },
        orderBy: { id: 'asc' },
        select: {
          id: true,
          work_day_id: true,
          start_check_in: true,
          end_check_in: true,
          start_check_out: true,
          end_check_out: true,
          scheduled_start_time: true,
          late_tolerance_minutes: true,
          updated_at: true,
        },
      }),
      db.oneTimeHolliday.findMany({
        where: {
          sekolah_id: identity.sekolah_id,
          holiday: { gte: startDate, lte: endDate },
        },
        select: { holiday: true, desc: true },
      }),
      db.annualHolliday.findMany({
        where: { sekolah_id: identity.sekolah_id },
        select: { day: true, month: true, desc: true },
      }),
    ]);

    if (query.pegawai_id !== undefined && employees.length === 0) {
      throw new NotFoundException(
        'Pegawai aktif tidak ditemukan pada sekolah ini.',
      );
    }

    const employeeIds = new Set(employees.map((employee) => employee.id));
    if (employeeIds.size === 0) {
      return this.emptyEmployeeAttendanceReport({
        query,
        school,
        principal,
        todayDate,
        now,
        calendarDays,
      });
    }

    const attendanceByEmployeeDate = new Map<
      string,
      (typeof attendances)[number]
    >();
    for (const attendance of attendances) {
      if (!employeeIds.has(attendance.pegawai_id)) continue;
      attendanceByEmployeeDate.set(
        `${attendance.pegawai_id}:${formatDateOnly(attendance.presensi_date)}`,
        attendance,
      );
    }

    const permitByEmployeeDate = new Map<
      string,
      Array<(typeof permits)[number]>
    >();
    for (const permit of permits) {
      if (!employeeIds.has(permit.pegawai_id)) continue;
      const first = Math.max(
        toSchoolDateOnly(formatDateOnly(permit.start_permit_date)).getTime(),
        startDate.getTime(),
      );
      const last = Math.min(
        toSchoolDateOnly(formatDateOnly(permit.end_permit_date)).getTime(),
        endDate.getTime(),
      );
      for (let instant = first; instant <= last; instant += 86_400_000) {
        const date = formatDateOnly(new Date(instant));
        const key = `${permit.pegawai_id}:${date}`;
        const list = permitByEmployeeDate.get(key) ?? [];
        list.push(permit);
        permitByEmployeeDate.set(key, list);
      }
    }

    const workDayByName = new Map(
      workDays.map((workDay) => [normalizeWorkDayName(workDay.name), workDay]),
    );
    const workTimeByWorkDay = new Map(
      workTimes.map((workTime) => [workTime.work_day_id, workTime]),
    );
    const oneTimeHolidayByDate = new Map(
      oneTimeHolidays.map((holiday) => [
        formatDateOnly(holiday.holiday),
        holiday.desc,
      ]),
    );
    const annualHolidayByMonthDay = new Map(
      annualHolidays.map((holiday) => [
        `${String(holiday.month).padStart(2, '0')}-${String(holiday.day).padStart(2, '0')}`,
        holiday.desc,
      ]),
    );

    type EmployeeAttendanceReportItem = {
      employee_id: number;
      nama: string | null;
      nip: string | null;
      jabatan: string | null;
      status_pegawai: string;
      tanggal: string;
      tanggal_label: string;
      hari: string;
      status: EmployeeAttendanceDailyStatus;
      status_label: string;
      check_in: string | null;
      check_out: string | null;
      attendance_evaluation: AttendanceEvaluation | null;
      keterangan: string;
      hari_wajib_dapat_ditentukan: boolean;
      kewajiban_diketahui: boolean;
      permit: {
        type: PermitType;
        start_date: string;
        end_date: string;
      } | null;
    };

    const items: EmployeeAttendanceReportItem[] = [];
    const recapByEmployee = new Map<number, EmployeeAttendanceRecap>();
    for (const employee of employees) {
      recapByEmployee.set(employee.id, createEmptyEmployeeAttendanceRecap());
    }
    const employeeCreatedDate = new Map(
      employees.map((employee) => [
        employee.id,
        getSchoolDateString(employee.created_at, school.timezone),
      ]),
    );

    for (
      let instant = startDate.getTime();
      instant <= endDate.getTime();
      instant += 86_400_000
    ) {
      const date = formatDateOnly(new Date(instant));
      const weekdayIndex = getSchoolWeekdayIndex(date, school.timezone);
      const weekdayName = getSchoolWeekdayName(weekdayIndex);
      const workDay = workDayByName.get(normalizeWorkDayName(weekdayName));
      const workTime = workDay
        ? (workTimeByWorkDay.get(workDay.id) ?? null)
        : null;
      const holidayDescription =
        oneTimeHolidayByDate.get(date) ??
        annualHolidayByMonthDay.get(date.slice(5)) ??
        null;
      const holiday = oneTimeHolidayByDate.has(date)
        ? true
        : annualHolidayByMonthDay.has(date.slice(5));
      const scheduleComplete = Boolean(
        workTime && isCompleteWorkTime(workTime),
      );
      const scheduleApplies = Boolean(
        workTime &&
        workTime.scheduled_start_time &&
        workTime.updated_at.getTime() <=
          schoolDateTimeToInstant(
            date,
            workTime.scheduled_start_time,
            school.timezone,
          ).getTime(),
      );
      const scheduleKnown =
        workDay == null || (scheduleComplete && scheduleApplies);
      const obligationKnown = holiday || scheduleKnown;
      const obligationEstablished = Boolean(
        workDay && scheduleComplete && scheduleApplies && !holiday,
      );
      const fillingWindowOpen =
        obligationEstablished &&
        date === todayDate &&
        workTime?.end_check_in != null &&
        dateContext.time <= workTime.end_check_in;
      const obligationDetermined = obligationKnown && !fillingWindowOpen;
      const obligated = obligationEstablished && !fillingWindowOpen;
      const countsTowardTotal = obligationEstablished;
      const dateLabel = formatSchoolDate(
        schoolDateTimeToInstant(date, '12:00', school.timezone),
        school.timezone,
      );

      for (const employee of employees) {
        if (date < (employeeCreatedDate.get(employee.id) ?? date)) continue;
        const key = `${employee.id}:${date}`;
        const attendance = attendanceByEmployeeDate.get(key) ?? null;
        const permitList = permitByEmployeeDate.get(key) ?? [];
        const permitType = resolvePermitTypeForDate(permitList);
        const status = resolveEmployeeAttendanceDailyStatus({
          hasCheckIn: attendance?.check_in_time != null,
          permitType,
          obligationKnown: obligationDetermined,
          obligated,
        });
        if (!status) continue;

        const timezone =
          attendance?.evaluation_timezone_snapshot &&
          isSupportedSchoolTimezone(attendance.evaluation_timezone_snapshot)
            ? attendance.evaluation_timezone_snapshot
            : school.timezone;
        const selectedPermit = permitType
          ? (permitList.find((permit) => permit.type === permitType) ?? null)
          : null;
        const statusLabel = EMPLOYEE_ATTENDANCE_REPORT_STATUS_LABELS[status];
        const keterangan = this.employeeAttendanceReportNote({
          status,
          attendance,
          permitType,
          obligationKnown: scheduleKnown,
          scheduleComplete,
          scheduleApplies,
          fillingWindowOpen,
          holiday: holidayDescription,
        });

        items.push({
          employee_id: employee.id,
          nama: employee.name,
          nip: employee.nip,
          jabatan: employee.jabatanSekolah.name,
          status_pegawai: employee.status_pegawai.toUpperCase(),
          tanggal: date,
          tanggal_label: dateLabel,
          hari: weekdayName,
          status,
          status_label: statusLabel,
          check_in: attendance?.check_in_time
            ? formatSchoolTime(attendance.check_in_time, timezone)
            : null,
          check_out: attendance?.check_out_time
            ? formatSchoolTime(attendance.check_out_time, timezone)
            : null,
          attendance_evaluation: attendance?.attendance_evaluation ?? null,
          keterangan,
          hari_wajib_dapat_ditentukan: countsTowardTotal,
          kewajiban_diketahui: obligationKnown,
          permit: selectedPermit
            ? {
                type: selectedPermit.type,
                start_date: formatDateOnly(selectedPermit.start_permit_date),
                end_date: formatDateOnly(selectedPermit.end_permit_date),
              }
            : null,
        });
        addEmployeeAttendanceStatusToRecap(
          recapByEmployee.get(employee.id)!,
          status,
          { countsTowardTotal, obligationKnown },
        );
      }
    }

    items.sort(
      (first, second) =>
        first.tanggal.localeCompare(second.tanggal) ||
        (first.nama ?? '').localeCompare(second.nama ?? '', 'id') ||
        first.employee_id - second.employee_id,
    );

    const employeesRecap = employees.map((employee) => ({
      id: employee.id,
      nama: employee.name,
      nip: employee.nip,
      jabatan: employee.jabatanSekolah.name,
      status_pegawai: employee.status_pegawai.toUpperCase(),
      ...recapByEmployee.get(employee.id)!,
    }));
    const allRecap = mergeEmployeeAttendanceRecaps(
      employeesRecap.map((employee) => ({
        hadir: employee.hadir,
        izin: employee.izin,
        dinas_luar: employee.dinas_luar,
        sakit: employee.sakit,
        cuti_hamil: employee.cuti_hamil,
        tk: employee.tk,
        total_hari: employee.total_hari,
        hari_wajib_belum_dapat_ditentukan:
          employee.hari_wajib_belum_dapat_ditentukan,
      })),
    );

    const filterStatus: EmployeeAttendanceReportFilterStatus =
      query.jenis === 'riwayat' ? query.status : 'semua';
    const filteredItems =
      filterStatus === 'semua'
        ? items
        : items.filter((item) => item.status === filterStatus);
    const filteredRecap = mergeEmployeeAttendanceRecaps(
      filteredItems.map((item) => {
        const recap = createEmptyEmployeeAttendanceRecap();
        addEmployeeAttendanceStatusToRecap(recap, item.status, {
          countsTowardTotal: item.hari_wajib_dapat_ditentukan,
          obligationKnown: item.kewajiban_diketahui,
        });
        return recap;
      }),
    );
    const summary = {
      ...(query.jenis === 'riwayat' ? filteredRecap : allRecap),
      total_records:
        query.jenis === 'riwayat' ? filteredItems.length : items.length,
    };

    const meta =
      school.meta &&
      typeof school.meta === 'object' &&
      !Array.isArray(school.meta)
        ? (school.meta as Record<string, unknown>)
        : {};
    const contact =
      meta.contact &&
      typeof meta.contact === 'object' &&
      !Array.isArray(meta.contact)
        ? (meta.contact as Record<string, unknown>)
        : {};
    const stringValue = (value: unknown) =>
      typeof value === 'string' && value.trim().length > 0
        ? value.trim()
        : null;

    return {
      jenis: query.jenis,
      periode: {
        tanggal_mulai: query.tanggal_mulai,
        tanggal_selesai: query.tanggal_selesai,
        tanggal_mulai_label: formatSchoolDate(
          schoolDateTimeToInstant(
            query.tanggal_mulai,
            '12:00',
            school.timezone,
          ),
          school.timezone,
        ),
        tanggal_selesai_label: formatSchoolDate(
          schoolDateTimeToInstant(
            query.tanggal_selesai,
            '12:00',
            school.timezone,
          ),
          school.timezone,
        ),
        hari_kalender: calendarDays,
      },
      hari_ini: todayDate,
      tanggal_cetak: todayDate,
      tanggal_cetak_label: formatSchoolDate(now, school.timezone),
      waktu_sekolah: dateContext.time,
      timezone: school.timezone,
      dibuat_pada: now.toISOString(),
      sekolah: {
        uuid: school.uuid,
        nama: school.name,
        alamat: school.alamat,
        kabupaten_kota: school.kabupaten_kota,
        logo: school.logo,
        email: stringValue(contact.email),
        website:
          stringValue(contact.website) ?? stringValue(contact.url) ?? null,
        kepala_sekolah: principal
          ? {
              nama: principal.name,
              nip: principal.nip,
              jabatan: principal.jabatanSekolah.name ?? 'Kepala Sekolah',
            }
          : null,
      },
      filter: {
        pegawai:
          query.pegawai_id === undefined
            ? null
            : employees[0]
              ? {
                  id: employees[0].id,
                  nama: employees[0].name,
                  nip: employees[0].nip,
                }
              : null,
        status: filterStatus,
        status_label:
          filterStatus === 'semua'
            ? 'Semua status'
            : EMPLOYEE_ATTENDANCE_REPORT_STATUS_LABELS[filterStatus],
      },
      employees: employeesRecap,
      items: query.jenis === 'riwayat' ? filteredItems : [],
      summary,
      catatan: [
        'Rekap dan riwayat dihitung dari sumber harian yang sama: satu pegawai pada satu tanggal hanya dihitung sekali.',
        'Presensi masuk yang tercatat diprioritaskan sebagai Hadir. Jika ada lebih dari satu izin pada tanggal yang sama, urutan prioritasnya Sakit, Cuti Hamil, Dinas Luar, lalu Izin.',
        'Total Hari hanya menghitung hari wajib yang dapat ditentukan. Status Hadir atau izin yang tercatat pada tanggal tanpa dasar kewajiban yang dapat dibuktikan tidak menambah Total Hari.',
        'Tanpa Keterangan hanya diberikan pada hari wajib yang jadwalnya dapat ditentukan dan batas pengisiannya sudah berakhir.',
        'Konfigurasi jadwal kerja saat ini hanya dianggap berlaku bila pembaruan terakhirnya sudah terjadi sebelum jam kerja wajib pada tanggal tersebut. Tanggal yang lebih lama tidak dipaksakan menjadi Tanpa Keterangan.',
        'Cakupan pegawai mengikuti status aktif saat laporan dibuat dan tetap dibatasi pada sekolah dari sesi.',
      ],
    };
  }

  private employeeAttendanceReportNote({
    status,
    attendance,
    permitType,
    obligationKnown,
    scheduleComplete,
    scheduleApplies,
    fillingWindowOpen,
    holiday,
  }: {
    status: EmployeeAttendanceDailyStatus;
    attendance: {
      check_in_time: Date | null;
      check_out_time: Date | null;
      attendance_evaluation: AttendanceEvaluation;
    } | null;
    permitType: PermitType | null;
    obligationKnown: boolean;
    scheduleComplete: boolean;
    scheduleApplies: boolean;
    fillingWindowOpen: boolean;
    holiday: string | null;
  }): string {
    if (status === 'hadir') {
      if (attendance?.attendance_evaluation === AttendanceEvaluation.LATE) {
        return 'Terlambat';
      }
      if (attendance?.attendance_evaluation === AttendanceEvaluation.ON_TIME) {
        return 'Tepat waktu';
      }
      return 'Hadir';
    }
    if (permitType) {
      return EMPLOYEE_ATTENDANCE_REPORT_STATUS_LABELS[
        permitType as EmployeeAttendanceReportStatus
      ];
    }
    if (status === 'tk') {
      return attendance?.check_out_time && !attendance.check_in_time
        ? 'Tanpa keterangan - belum/tidak absen masuk; hanya waktu keluar tercatat'
        : 'Tanpa keterangan';
    }
    if (fillingWindowOpen) {
      return 'Batas pengisian presensi belum berakhir';
    }
    if (holiday) return `Hari libur - ${holiday}`;
    if (!scheduleApplies) {
      return 'Konfigurasi jadwal kerja belum berlaku pada tanggal ini';
    }
    if (!obligationKnown || !scheduleComplete) {
      return 'Jam wajib presensi belum lengkap';
    }
    return 'Kewajiban hadir belum dapat ditentukan';
  }

  private emptyEmployeeAttendanceReport({
    query,
    school,
    principal,
    todayDate,
    now,
    calendarDays,
  }: {
    query: EmployeeAttendanceReportQueryDto;
    school: {
      uuid: string;
      name: string | null;
      alamat: string | null;
      kabupaten_kota: string | null;
      logo: string | null;
      timezone: string;
      meta: Prisma.JsonValue | null;
    };
    principal: {
      name: string | null;
      nip: string | null;
      jabatanSekolah: { name: string | null };
    } | null;
    todayDate: string;
    now: Date;
    calendarDays: number;
  }) {
    const meta =
      school.meta &&
      typeof school.meta === 'object' &&
      !Array.isArray(school.meta)
        ? (school.meta as Record<string, unknown>)
        : {};
    const contact =
      meta.contact &&
      typeof meta.contact === 'object' &&
      !Array.isArray(meta.contact)
        ? (meta.contact as Record<string, unknown>)
        : {};
    const stringValue = (value: unknown) =>
      typeof value === 'string' && value.trim().length > 0
        ? value.trim()
        : null;
    return {
      jenis: query.jenis,
      periode: {
        tanggal_mulai: query.tanggal_mulai,
        tanggal_selesai: query.tanggal_selesai,
        tanggal_mulai_label: query.tanggal_mulai,
        tanggal_selesai_label: query.tanggal_selesai,
        hari_kalender: calendarDays,
      },
      hari_ini: todayDate,
      tanggal_cetak: todayDate,
      tanggal_cetak_label: formatSchoolDate(now, school.timezone),
      waktu_sekolah: formatSchoolTime(now, school.timezone),
      timezone: school.timezone,
      dibuat_pada: now.toISOString(),
      sekolah: {
        uuid: school.uuid,
        nama: school.name,
        alamat: school.alamat,
        kabupaten_kota: school.kabupaten_kota,
        logo: school.logo,
        email: stringValue(contact.email),
        website:
          stringValue(contact.website) ?? stringValue(contact.url) ?? null,
        kepala_sekolah: principal
          ? {
              nama: principal.name,
              nip: principal.nip,
              jabatan: principal.jabatanSekolah.name ?? 'Kepala Sekolah',
            }
          : null,
      },
      filter: {
        pegawai: null,
        status: query.jenis === 'riwayat' ? query.status : 'semua',
        status_label:
          query.jenis === 'riwayat' && query.status !== 'semua'
            ? EMPLOYEE_ATTENDANCE_REPORT_STATUS_LABELS[query.status]
            : 'Semua status',
      },
      employees: [],
      items: [],
      summary: {
        ...createEmptyEmployeeAttendanceRecap(),
        total_records: 0,
      },
      catatan: [
        'Belum ada pegawai aktif yang dapat dihitung pada rentang tanggal ini.',
      ],
    };
  }

  private throwSafeError(error: unknown, message: string): never {
    if (error instanceof HttpException) throw error;
    throw new InternalServerErrorException(message);
  }
}
