import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { StatusPresensiSiswa } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

export class MobileReportSummaryQueryDto {
  @ApiPropertyOptional({ example: 3 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'kelas_id harus berupa bilangan bulat' })
  @Min(1, { message: 'kelas_id tidak valid' })
  kelas_id?: number;

  @ApiPropertyOptional({ example: 12 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'subject_schedule_id harus berupa bilangan bulat' })
  @Min(1, { message: 'subject_schedule_id tidak valid' })
  subject_schedule_id?: number;
}

export const EMPLOYEE_REPORT_DETAIL_STATUSES = [
  'SUDAH_MASUK',
  'TERLAMBAT',
  'SAKIT',
  'IZIN',
  'BELUM_PRESENSI',
] as const;

export type EmployeeReportDetailStatus =
  (typeof EMPLOYEE_REPORT_DETAIL_STATUSES)[number];

export const STUDENT_REPORT_DETAIL_STATUSES = [
  ...Object.values(StatusPresensiSiswa),
  'BELUM_DIABSEN',
] as const;

export type StudentReportDetailStatus =
  (typeof STUDENT_REPORT_DETAIL_STATUSES)[number];

export class MobileReportDetailsQueryDto {
  @ApiProperty({ enum: ['siswa', 'pegawai'] })
  @IsIn(['siswa', 'pegawai'], { message: 'Jenis rincian tidak valid' })
  jenis!: 'siswa' | 'pegawai';

  @ApiProperty({ example: 'HADIR' })
  @IsIn(
    [...STUDENT_REPORT_DETAIL_STATUSES, ...EMPLOYEE_REPORT_DETAIL_STATUSES],
    {
      message: 'Status rincian tidak valid',
    },
  )
  status!: StudentReportDetailStatus | EmployeeReportDetailStatus;

  @ApiPropertyOptional({ example: 3 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'kelas_id harus berupa bilangan bulat' })
  @Min(1, { message: 'kelas_id tidak valid' })
  kelas_id?: number;

  @ApiPropertyOptional({ example: 12 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'subject_schedule_id harus berupa bilangan bulat' })
  @Min(1, { message: 'subject_schedule_id tidak valid' })
  subject_schedule_id?: number;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Page harus berupa bilangan bulat' })
  @Min(1, { message: 'Page minimal 1' })
  page: number = 1;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Limit harus berupa bilangan bulat' })
  @Min(1, { message: 'Limit minimal 1' })
  @Max(100, { message: 'Limit maksimal 100' })
  limit: number = 20;
}

export {
  EMPLOYEE_ATTENDANCE_REPORT_FILTER_STATUSES as MOBILE_EMPLOYEE_ATTENDANCE_REPORT_FILTER_STATUSES,
  EmployeeAttendanceReportQueryDto as MobileEmployeeAttendanceReportQueryDto,
} from '../../../sekolah/laporan_presensi/dto/employee-attendance-report.dto';
export type { EmployeeAttendanceReportFilterStatus as MobileEmployeeAttendanceReportFilterStatus } from '../../../sekolah/laporan_presensi/dto/employee-attendance-report.dto';
