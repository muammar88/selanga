import {
  IsBoolean,
  IsDateString,
  IsNotEmpty,
  IsString,
  ValidateIf,
} from 'class-validator';

export class UpdateTahunAjaranDto {
  @ValidateIf((_object, value) => value !== undefined)
  @IsNotEmpty({ message: 'Nama tahun ajaran tidak boleh kosong' })
  @IsString({ message: 'Nama tahun ajaran harus berupa string' })
  name?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsNotEmpty({ message: 'Tanggal mulai tahun ajaran tidak boleh kosong' })
  @IsDateString(
    { strict: true },
    { message: 'Tanggal mulai tahun ajaran tidak valid' },
  )
  start_date?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsNotEmpty({ message: 'Tanggal akhir tahun ajaran tidak boleh kosong' })
  @IsDateString(
    { strict: true },
    { message: 'Tanggal akhir tahun ajaran tidak valid' },
  )
  end_date?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean({
    message: 'Status aktif tahun ajaran harus berupa boolean',
  })
  active?: boolean;
}
