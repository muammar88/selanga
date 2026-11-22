import { AttendanceEvaluation, StatusPresensiSiswa } from '@prisma/client';

export type StudentAttendanceCounts = {
  student_total: number;
  hadir: number;
  sakit: number;
  izin: number;
  alpha: number;
  belum_diabsen: number;
};

export type ClassAttendanceGroupInput = {
  subject_schedule_id: number;
  status: StatusPresensiSiswa;
  siswa: { kelas_id: number | null };
  subjectSchedule: { kelas_id: number };
};

export type ClassAttendanceGroup = {
  subject_schedule_id: number;
  status: StatusPresensiSiswa;
  count: number;
};

export const aggregateClassAttendanceGroups = (
  records: ClassAttendanceGroupInput[],
): ClassAttendanceGroup[] => {
  const totals = new Map<string, ClassAttendanceGroup>();
  for (const record of records) {
    if (
      record.siswa.kelas_id === null ||
      record.siswa.kelas_id !== record.subjectSchedule.kelas_id
    ) {
      continue;
    }
    const key = `${record.subject_schedule_id}:${record.status}`;
    const current = totals.get(key);
    if (current) {
      current.count++;
    } else {
      totals.set(key, {
        subject_schedule_id: record.subject_schedule_id,
        status: record.status,
        count: 1,
      });
    }
  }
  return [...totals.values()];
};

export const calculateStudentAttendanceCounts = (
  studentTotal: number,
  records: Array<{
    status: StatusPresensiSiswa;
    count: number;
  }>,
): StudentAttendanceCounts => {
  const totals = new Map<StatusPresensiSiswa, number>();
  for (const record of records) {
    totals.set(record.status, (totals.get(record.status) ?? 0) + record.count);
  }
  const hadir = totals.get(StatusPresensiSiswa.HADIR) ?? 0;
  const sakit = totals.get(StatusPresensiSiswa.SAKIT) ?? 0;
  const izin = totals.get(StatusPresensiSiswa.IZIN) ?? 0;
  const alpha = totals.get(StatusPresensiSiswa.ALPHA) ?? 0;
  const recorded = hadir + sakit + izin + alpha;

  return {
    student_total: studentTotal,
    hadir,
    sakit,
    izin,
    alpha,
    belum_diabsen: Math.max(0, studentTotal - recorded),
  };
};

export type EmployeeAttendanceInput = {
  id: number;
  check_in_time: Date | null;
  attendance_evaluation: AttendanceEvaluation | null;
  permit_type: 'sakit' | 'izin' | null;
};

export type EmployeeAttendanceCounts = {
  employee_total: number;
  present: number;
  on_time: number;
  late: number;
  not_evaluated: number;
  sick: number;
  permit: number;
  not_checked_in: number;
};

export const calculateEmployeeAttendanceCounts = (
  employees: EmployeeAttendanceInput[],
  obligationAvailable: boolean,
): EmployeeAttendanceCounts => {
  const result: EmployeeAttendanceCounts = {
    employee_total: employees.length,
    present: 0,
    on_time: 0,
    late: 0,
    not_evaluated: 0,
    sick: 0,
    permit: 0,
    not_checked_in: 0,
  };

  for (const employee of employees) {
    if (employee.check_in_time) {
      result.present++;
      if (employee.attendance_evaluation === AttendanceEvaluation.ON_TIME) {
        result.on_time++;
      } else if (employee.attendance_evaluation === AttendanceEvaluation.LATE) {
        result.late++;
      } else {
        result.not_evaluated++;
      }
      continue;
    }
    if (employee.permit_type === 'sakit') {
      result.sick++;
    } else if (employee.permit_type === 'izin') {
      result.permit++;
    } else if (obligationAvailable) {
      result.not_checked_in++;
    }
  }

  return result;
};
