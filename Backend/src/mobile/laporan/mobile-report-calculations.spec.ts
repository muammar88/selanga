import { AttendanceEvaluation, StatusPresensiSiswa } from '@prisma/client';
import {
  aggregateClassAttendanceGroups,
  calculateEmployeeAttendanceCounts,
  calculateStudentAttendanceCounts,
} from './mobile-report-calculations';

describe('mobile report calculations', () => {
  it('excludes an old schedule record after the student moves classes', () => {
    const groups = aggregateClassAttendanceGroups([
      {
        subject_schedule_id: 12,
        status: StatusPresensiSiswa.HADIR,
        siswa: { kelas_id: 3 },
        subjectSchedule: { kelas_id: 3 },
      },
      {
        subject_schedule_id: 12,
        status: StatusPresensiSiswa.HADIR,
        siswa: { kelas_id: 4 },
        subjectSchedule: { kelas_id: 3 },
      },
      {
        subject_schedule_id: 12,
        status: StatusPresensiSiswa.IZIN,
        siswa: { kelas_id: 3 },
        subjectSchedule: { kelas_id: 3 },
      },
      {
        subject_schedule_id: 12,
        status: StatusPresensiSiswa.ALPHA,
        siswa: { kelas_id: null },
        subjectSchedule: { kelas_id: 3 },
      },
    ]);

    expect(groups).toEqual([
      {
        subject_schedule_id: 12,
        status: StatusPresensiSiswa.HADIR,
        count: 1,
      },
      {
        subject_schedule_id: 12,
        status: StatusPresensiSiswa.IZIN,
        count: 1,
      },
    ]);
  });

  it('derives unrecorded students from one schedule without double counting', () => {
    const counts = calculateStudentAttendanceCounts(30, [
      { status: StatusPresensiSiswa.HADIR, count: 25 },
      { status: StatusPresensiSiswa.SAKIT, count: 1 },
      { status: StatusPresensiSiswa.IZIN, count: 1 },
      { status: StatusPresensiSiswa.ALPHA, count: 1 },
    ]);

    expect(counts).toEqual({
      student_total: 30,
      hadir: 25,
      sakit: 1,
      izin: 1,
      alpha: 1,
      belum_diabsen: 2,
    });
    expect(
      counts.hadir +
        counts.sakit +
        counts.izin +
        counts.alpha +
        counts.belum_diabsen,
    ).toBe(30);
  });

  it('prioritizes check-in over permit and keeps late inside present', () => {
    const counts = calculateEmployeeAttendanceCounts(
      [
        {
          id: 1,
          check_in_time: new Date('2026-11-22T01:00:00.000Z'),
          attendance_evaluation: AttendanceEvaluation.LATE,
          permit_type: 'izin',
        },
        {
          id: 2,
          check_in_time: null,
          attendance_evaluation: null,
          permit_type: 'sakit',
        },
        {
          id: 3,
          check_in_time: null,
          attendance_evaluation: null,
          permit_type: 'izin',
        },
        {
          id: 4,
          check_in_time: null,
          attendance_evaluation: null,
          permit_type: null,
        },
      ],
      true,
    );

    expect(counts).toEqual({
      employee_total: 4,
      present: 1,
      on_time: 0,
      late: 1,
      not_evaluated: 0,
      sick: 1,
      permit: 1,
      not_checked_in: 1,
    });
    expect(counts.late).toBeLessThanOrEqual(counts.present);
  });

  it('does not invent missing employees when obligation cannot be determined', () => {
    const counts = calculateEmployeeAttendanceCounts(
      [
        {
          id: 4,
          check_in_time: null,
          attendance_evaluation: null,
          permit_type: null,
        },
      ],
      false,
    );

    expect(counts.not_checked_in).toBe(0);
  });
});
