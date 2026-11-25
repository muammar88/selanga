import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Min,
} from 'class-validator';
export const EMPLOYEE_ATTENDANCE_REPORT_FILTER_STATUSES = [
  'semua',
  'hadir',
  'izin',
  'dinas_luar',
  'sakit',
  'cuti_hamil',
  'tk',
] as const;

export type EmployeeAttendanceReportFilterStatus =
  (typeof EMPLOYEE_ATTENDANCE_REPORT_FILTER_STATUSES)[number];

export class EmployeeAttendanceReportQueryDto {
  @ApiProperty({ enum: ['rekap', 'riwayat'] })
  @IsIn(['rekap', 'riwayat'], {
    message: 'Jenis laporan absensi pegawai tidak valid',
  })
  jenis!: 'rekap' | 'riwayat';

  @ApiProperty({ example: '2026-11-01' })
  @IsString({ message: 'tanggal_mulai wajib berupa tanggal' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'tanggal_mulai harus menggunakan format YYYY-MM-DD',
  })
  tanggal_mulai!: string;

  @ApiProperty({ example: '2026-11-25' })
  @IsString({ message: 'tanggal_selesai wajib berupa tanggal' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'tanggal_selesai harus menggunakan format YYYY-MM-DD',
  })
  tanggal_selesai!: string;

  @ApiPropertyOptional({ example: 12 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'pegawai_id harus berupa bilangan bulat' })
  @Min(1, { message: 'pegawai_id tidak valid' })
  pegawai_id?: number;

  @ApiPropertyOptional({
    enum: EMPLOYEE_ATTENDANCE_REPORT_FILTER_STATUSES,
    default: 'semua',
  })
  @IsOptional()
  @IsIn(EMPLOYEE_ATTENDANCE_REPORT_FILTER_STATUSES, {
    message: 'Status kehadiran riwayat tidak valid',
  })
  status: EmployeeAttendanceReportFilterStatus = 'semua';
}
