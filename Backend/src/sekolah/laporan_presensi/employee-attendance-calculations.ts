import { PermitType } from '@prisma/client';

export const EMPLOYEE_ATTENDANCE_REPORT_STATUSES = [
  'hadir',
  'izin',
  'dinas_luar',
  'sakit',
  'cuti_hamil',
  'tk',
] as const;

export type EmployeeAttendanceReportStatus =
  (typeof EMPLOYEE_ATTENDANCE_REPORT_STATUSES)[number];

export type EmployeeAttendanceDailyStatus =
  | EmployeeAttendanceReportStatus
  | 'belum_dapat_ditentukan';

export type EmployeeAttendanceReportFilterStatus =
  | 'semua'
  | EmployeeAttendanceReportStatus;

export type EmployeeAttendanceRecap = {
  hadir: number;
  izin: number;
  dinas_luar: number;
  sakit: number;
  cuti_hamil: number;
  tk: number;
  total_hari: number;
  hari_wajib_belum_dapat_ditentukan: number;
};

const PERMIT_PRIORITY: Record<PermitType, number> = {
  sakit: 4,
  cuti_hamil: 3,
  dinas_luar: 2,
  izin: 1,
};

export const mapPermitTypeToReportStatus = (
  type: PermitType,
): EmployeeAttendanceReportStatus => type;

export const resolvePermitTypeForDate = (
  permits: Array<{ type: PermitType }>,
): PermitType | null =>
  permits.reduce<PermitType | null>((selected, permit) => {
    if (!selected) return permit.type;
    return PERMIT_PRIORITY[permit.type] > PERMIT_PRIORITY[selected]
      ? permit.type
      : selected;
  }, null);

export const resolveEmployeeAttendanceDailyStatus = ({
  hasCheckIn,
  permitType,
  obligationKnown,
  obligated,
}: {
  hasCheckIn: boolean;
  permitType: PermitType | null;
  obligationKnown: boolean;
  obligated: boolean;
}): EmployeeAttendanceDailyStatus | null => {
  if (hasCheckIn) return 'hadir';
  if (permitType) return mapPermitTypeToReportStatus(permitType);
  if (!obligationKnown) return 'belum_dapat_ditentukan';
  if (!obligated) return null;
  return 'tk';
};

export const createEmptyEmployeeAttendanceRecap =
  (): EmployeeAttendanceRecap => ({
    hadir: 0,
    izin: 0,
    dinas_luar: 0,
    sakit: 0,
    cuti_hamil: 0,
    tk: 0,
    total_hari: 0,
    hari_wajib_belum_dapat_ditentukan: 0,
  });

export const addEmployeeAttendanceStatusToRecap = (
  recap: EmployeeAttendanceRecap,
  status: EmployeeAttendanceDailyStatus,
  {
    countsTowardTotal,
    obligationKnown,
  }: {
    countsTowardTotal: boolean;
    obligationKnown: boolean;
  },
): void => {
  if (countsTowardTotal) {
    recap.total_hari++;
  }
  if (!obligationKnown || status === 'belum_dapat_ditentukan') {
    recap.hari_wajib_belum_dapat_ditentukan++;
  }
  if (status !== 'belum_dapat_ditentukan') {
    recap[status]++;
  }
};

export const mergeEmployeeAttendanceRecaps = (
  recaps: EmployeeAttendanceRecap[],
): EmployeeAttendanceRecap =>
  recaps.reduce((total, recap) => {
    total.hadir += recap.hadir;
    total.izin += recap.izin;
    total.dinas_luar += recap.dinas_luar;
    total.sakit += recap.sakit;
    total.cuti_hamil += recap.cuti_hamil;
    total.tk += recap.tk;
    total.total_hari += recap.total_hari;
    total.hari_wajib_belum_dapat_ditentukan +=
      recap.hari_wajib_belum_dapat_ditentukan;
    return total;
  }, createEmptyEmployeeAttendanceRecap());
