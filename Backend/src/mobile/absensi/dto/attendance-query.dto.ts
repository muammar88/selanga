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
  ValidateNested,
} from 'class-validator';

export const STUDENT_ATTENDANCE_BATCH_LIMIT = 100;
export const STUDENT_ATTENDANCE_NOTE_MAX_LENGTH = 500;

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
