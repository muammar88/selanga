import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { StatusPresensiSiswa } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  Validate,
  ValidateNested,
  ValidateIf,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import type { ValidationArguments } from 'class-validator';

export const STUDENT_ATTENDANCE_BATCH_LIMIT = 100;
export const STUDENT_ATTENDANCE_NOTE_MAX_LENGTH = 500;
export const STUDENT_QR_PAYLOAD_MAX_LENGTH = 128;

export enum StudentAttendanceCategory {
  UMUM = 'umum',
  MATA_PELAJARAN = 'mata_pelajaran',
}

export class AttendanceHistoryQueryDto {
  @ApiPropertyOptional({
    description:
      'Bulan riwayat (YYYY-MM). Bila kosong, memakai bulan berjalan sekolah.',
    example: '2026-11',
  })
  @IsOptional()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, {
    message: 'Bulan harus menggunakan format YYYY-MM',
  })
  month?: string;

  @ApiPropertyOptional({
    description:
      'Filter tahun ajaran. Bila kosong, semua tahun ajaran dan jadwal legacy ditampilkan.',
    example: 4,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'tahun_ajaran_id harus berupa bilangan bulat' })
  @Min(1, { message: 'tahun_ajaran_id tidak valid' })
  tahun_ajaran_id?: number;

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

export class StudentRosterQueryDto {
  @ApiProperty({ example: 12 })
  @Type(() => Number)
  @IsInt({ message: 'subject_schedule_id harus berupa bilangan bulat' })
  @Min(1, { message: 'subject_schedule_id tidak valid' })
  subject_schedule_id!: number;

  @ApiProperty({ example: '2026-11-21' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Tanggal harus menggunakan format YYYY-MM-DD',
  })
  date!: string;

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

export class StudentHistoryQueryDto extends AttendanceHistoryQueryDto {
  @ApiProperty({ example: 3 })
  @Type(() => Number)
  @IsInt({ message: 'kelas_id harus berupa bilangan bulat' })
  @Min(1, { message: 'kelas_id tidak valid' })
  kelas_id!: number;
}

@ValidatorConstraint({ name: 'studentAttendanceScanContext', async: false })
export class StudentAttendanceScanContextConstraint implements ValidatorConstraintInterface {
  validate(_value: unknown, args: ValidationArguments): boolean {
    const dto = args.object as ScanStudentAttendanceDto;
    if (dto.category === StudentAttendanceCategory.UMUM) {
      return (
        Number.isInteger(dto.jenis_absensi_umum_id) &&
        Number(dto.jenis_absensi_umum_id) > 0 &&
        dto.subject_schedule_id == null
      );
    }
    if (dto.category === StudentAttendanceCategory.MATA_PELAJARAN) {
      return (
        Number.isInteger(dto.subject_schedule_id) &&
        Number(dto.subject_schedule_id) > 0 &&
        dto.jenis_absensi_umum_id == null
      );
    }
    return false;
  }

  defaultMessage(): string {
    return 'Pilih tepat satu konteks absensi yang sesuai dengan kategorinya';
  }
}

export class ScanStudentAttendanceDto {
  @ApiProperty({ enum: StudentAttendanceCategory })
  @IsEnum(StudentAttendanceCategory, {
    message: 'Kategori absensi siswa tidak valid',
  })
  @Validate(StudentAttendanceScanContextConstraint)
  category!: StudentAttendanceCategory;

  @ApiProperty({
    description: 'ID tahun ajaran yang sedang ditampilkan mobile',
    example: 4,
  })
  @Type(() => Number)
  @IsInt({ message: 'academic_year_id harus berupa bilangan bulat' })
  @Min(1, { message: 'academic_year_id tidak valid' })
  academic_year_id!: number;

  @ApiProperty({
    description: 'Tanggal sekolah yang sedang ditampilkan mobile',
    example: '2026-11-21',
  })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Tanggal harus menggunakan format YYYY-MM-DD',
  })
  date!: string;

  @ApiPropertyOptional({ example: 4 })
  @ValidateIf(
    (dto: ScanStudentAttendanceDto) =>
      dto.category === StudentAttendanceCategory.UMUM,
  )
  @Type(() => Number)
  @IsInt({ message: 'jenis_absensi_umum_id harus berupa bilangan bulat' })
  @Min(1, { message: 'jenis_absensi_umum_id tidak valid' })
  jenis_absensi_umum_id?: number;

  @ApiPropertyOptional({ example: 12 })
  @ValidateIf(
    (dto: ScanStudentAttendanceDto) =>
      dto.category === StudentAttendanceCategory.MATA_PELAJARAN,
  )
  @Type(() => Number)
  @IsInt({ message: 'subject_schedule_id harus berupa bilangan bulat' })
  @Min(1, { message: 'subject_schedule_id tidak valid' })
  subject_schedule_id?: number;

  @ApiProperty({
    description: 'Payload QR siswa dengan format selanga:student:v1:<uuid>',
    maxLength: STUDENT_QR_PAYLOAD_MAX_LENGTH,
  })
  @IsString({ message: 'QR payload harus berupa teks' })
  @MaxLength(STUDENT_QR_PAYLOAD_MAX_LENGTH, {
    message: `QR payload maksimal ${STUDENT_QR_PAYLOAD_MAX_LENGTH} karakter`,
  })
  @Matches(/^selanga:student:v1:[0-9a-fA-F-]{36}$/, {
    message: 'QR siswa tidak valid',
  })
  qr_payload!: string;
}

export class StudentAttendanceEntryDto {
  @ApiProperty({ example: 81 })
  @Type(() => Number)
  @IsInt({ message: 'siswa_id harus berupa bilangan bulat' })
  @Min(1, { message: 'siswa_id tidak valid' })
  siswa_id!: number;

  @ApiProperty({ enum: StatusPresensiSiswa })
  @IsEnum(StatusPresensiSiswa, { message: 'Status absensi siswa tidak valid' })
  status!: StatusPresensiSiswa;

  @ApiPropertyOptional({
    maxLength: STUDENT_ATTENDANCE_NOTE_MAX_LENGTH,
    nullable: true,
  })
  @IsOptional()
  @IsString({ message: 'Catatan harus berupa teks' })
  @MaxLength(STUDENT_ATTENDANCE_NOTE_MAX_LENGTH, {
    message: `Catatan maksimal ${STUDENT_ATTENDANCE_NOTE_MAX_LENGTH} karakter`,
  })
  note?: string | null;
}

export class SaveStudentAttendanceDto {
  @ApiProperty({ example: 12 })
  @Type(() => Number)
  @IsInt({ message: 'subject_schedule_id harus berupa bilangan bulat' })
  @Min(1, { message: 'subject_schedule_id tidak valid' })
  subject_schedule_id!: number;

  @ApiProperty({ example: '2026-11-21' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Tanggal harus menggunakan format YYYY-MM-DD',
  })
  date!: string;

  @ApiProperty({
    type: [StudentAttendanceEntryDto],
    minItems: 1,
    maxItems: STUDENT_ATTENDANCE_BATCH_LIMIT,
  })
  @IsArray({ message: 'Entries harus berupa array' })
  @ArrayMinSize(1, { message: 'Entries tidak boleh kosong' })
  @ArrayMaxSize(STUDENT_ATTENDANCE_BATCH_LIMIT, {
    message: `Entries maksimal ${STUDENT_ATTENDANCE_BATCH_LIMIT} siswa per batch`,
  })
  @ValidateNested({ each: true })
  @Type(() => StudentAttendanceEntryDto)
  entries!: StudentAttendanceEntryDto[];
}
