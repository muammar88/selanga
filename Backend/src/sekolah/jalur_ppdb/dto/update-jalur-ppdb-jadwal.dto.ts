import { Type } from 'class-transformer';
import { IsArray, IsOptional, IsString, ValidateNested } from 'class-validator';

export class JadwalItemDto {
  @IsString({ message: 'Kegiatan harus berupa teks' })
  kegiatan!: string;

  @IsString({ message: 'Tanggal harus berupa teks' })
  tgl!: string;

  @IsOptional()
  @IsString({ message: 'Tipe harus berupa teks' })
  type?: string | null;
}

export class UpdateJalurPpdbJadwalDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => JadwalItemDto)
  jadwal!: JadwalItemDto[];
}
