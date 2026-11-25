import { PermitType } from '@prisma/client';
import {
  addEmployeeAttendanceStatusToRecap,
  createEmptyEmployeeAttendanceRecap,
  mergeEmployeeAttendanceRecaps,
  resolveEmployeeAttendanceDailyStatus,
  resolvePermitTypeForDate,
} from './mobile-employee-attendance-report';

describe('mobile employee attendance report normalization', () => {
  it('prioritizes check-in over every permit', () => {
    expect(
      resolveEmployeeAttendanceDailyStatus({
        hasCheckIn: true,
        permitType: PermitType.sakit,
        obligationKnown: true,
        obligated: true,
      }),
    ).toBe('hadir');
  });

  it('maps all four permit types without grouping them as izin', () => {
    const cases = [
      [PermitType.dinas_luar, 'dinas_luar'],
      [PermitType.izin, 'izin'],
      [PermitType.cuti_hamil, 'cuti_hamil'],
      [PermitType.sakit, 'sakit'],
    ] as const;

    for (const [permitType, expected] of cases) {
      expect(
        resolveEmployeeAttendanceDailyStatus({
          hasCheckIn: false,
          permitType,
          obligationKnown: true,
          obligated: true,
        }),
      ).toBe(expected);
    }
  });

  it('resolves overlapping permits deterministically', () => {
    expect(
      resolvePermitTypeForDate([
        { type: PermitType.izin },
        { type: PermitType.dinas_luar },
        { type: PermitType.cuti_hamil },
        { type: PermitType.sakit },
      ]),
    ).toBe(PermitType.sakit);
    expect(
      resolvePermitTypeForDate([
        { type: PermitType.izin },
        { type: PermitType.dinas_luar },
      ]),
    ).toBe(PermitType.dinas_luar);
  });

  it('creates TK only for a known obligation and keeps unknown days separate', () => {
    expect(
      resolveEmployeeAttendanceDailyStatus({
        hasCheckIn: false,
        permitType: null,
        obligationKnown: true,
        obligated: true,
      }),
    ).toBe('tk');
    expect(
      resolveEmployeeAttendanceDailyStatus({
        hasCheckIn: false,
        permitType: null,
        obligationKnown: true,
        obligated: false,
      }),
    ).toBeNull();
    expect(
      resolveEmployeeAttendanceDailyStatus({
        hasCheckIn: false,
        permitType: null,
        obligationKnown: false,
        obligated: false,
      }),
    ).toBe('belum_dapat_ditentukan');
  });

  it('counts day-employee units once and excludes undetermined days from total_hari', () => {
    const recap = createEmptyEmployeeAttendanceRecap();
    for (const status of ['hadir', 'izin', 'tk'] as const) {
      addEmployeeAttendanceStatusToRecap(recap, status, {
        countsTowardTotal: true,
        obligationKnown: true,
      });
    }
    addEmployeeAttendanceStatusToRecap(recap, 'belum_dapat_ditentukan', {
      countsTowardTotal: false,
      obligationKnown: false,
    });

    expect(recap).toEqual({
      hadir: 1,
      izin: 1,
      dinas_luar: 0,
      sakit: 0,
      cuti_hamil: 0,
      tk: 1,
      total_hari: 3,
      hari_wajib_belum_dapat_ditentukan: 1,
    });
    const merged = mergeEmployeeAttendanceRecaps([recap, recap]);
    expect(merged.total_hari).toBe(6);
    expect(merged.hari_wajib_belum_dapat_ditentukan).toBe(2);
  });

  it('keeps a recorded status separate from Total Hari when obligation is unknown', () => {
    const recap = createEmptyEmployeeAttendanceRecap();
    addEmployeeAttendanceStatusToRecap(recap, 'hadir', {
      countsTowardTotal: false,
      obligationKnown: false,
    });

    expect(recap).toEqual({
      hadir: 1,
      izin: 0,
      dinas_luar: 0,
      sakit: 0,
      cuti_hamil: 0,
      tk: 0,
      total_hari: 0,
      hari_wajib_belum_dapat_ditentukan: 1,
    });
  });

  it('keeps known holidays separate from undetermined obligations', () => {
    const recap = createEmptyEmployeeAttendanceRecap();
    addEmployeeAttendanceStatusToRecap(recap, 'izin', {
      countsTowardTotal: false,
      obligationKnown: true,
    });

    expect(recap).toEqual({
      hadir: 0,
      izin: 1,
      dinas_luar: 0,
      sakit: 0,
      cuti_hamil: 0,
      tk: 0,
      total_hari: 0,
      hari_wajib_belum_dapat_ditentukan: 0,
    });
  });

  it('counts a known mandatory day even before its status is determined', () => {
    const recap = createEmptyEmployeeAttendanceRecap();
    addEmployeeAttendanceStatusToRecap(recap, 'belum_dapat_ditentukan', {
      countsTowardTotal: true,
      obligationKnown: true,
    });

    expect(recap.total_hari).toBe(1);
    expect(recap.hari_wajib_belum_dapat_ditentukan).toBe(1);
  });
});
