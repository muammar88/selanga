import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsISO8601,
  IsNumber,
  Max,
  Min,
} from 'class-validator';

function numberValue(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string' && value.trim() === '') return value;
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Number(value);
  return value;
}

export class RecordEmployeeAttendanceDto {
  @ApiProperty({
    description: 'Latitude perangkat pada saat tombol absensi ditekan',
    example: 4.695135,
    minimum: -90,
    maximum: 90,
  })
  @Transform(({ value }) => numberValue(value))
  @IsNumber(
    { allowInfinity: false, allowNaN: false },
    { message: 'latitude harus berupa angka yang valid' },
  )
  @Min(-90, { message: 'latitude harus berada pada rentang -90 sampai 90' })
  @Max(90, { message: 'latitude harus berada pada rentang -90 sampai 90' })
  latitude!: number;

  @ApiProperty({
    description: 'Longitude perangkat pada saat tombol absensi ditekan',
    example: 96.759255,
    minimum: -180,
    maximum: 180,
  })
  @Transform(({ value }) => numberValue(value))
  @IsNumber(
    { allowInfinity: false, allowNaN: false },
    { message: 'longitude harus berupa angka yang valid' },
  )
  @Min(-180, {
    message: 'longitude harus berada pada rentang -180 sampai 180',
  })
  @Max(180, {
    message: 'longitude harus berada pada rentang -180 sampai 180',
  })
  longitude!: number;

  @ApiProperty({
    description: 'Akurasi perangkat dalam meter',
    example: 18.5,
    minimum: 0,
  })
  @Transform(({ value }) => numberValue(value))
  @IsNumber(
    { allowInfinity: false, allowNaN: false },
    { message: 'accuracy harus berupa angka yang valid' },
  )
  @Min(0, { message: 'accuracy tidak boleh negatif' })
  accuracy!: number;

  @ApiProperty({
    description: 'Waktu ISO-8601 ketika posisi diambil perangkat',
    example: '2026-11-26T01:02:03.000Z',
  })
  @IsISO8601(
    { strict: true, strictSeparator: true },
    { message: 'captured_at harus berupa timestamp ISO-8601 yang valid' },
  )
  captured_at!: string;
}
