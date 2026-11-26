import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  Min,
} from 'class-validator';

export const SISWA_PRINT_BATCH_LIMIT = 500;

export class PrintSiswaDataDto {
  @IsArray({ message: 'ids harus berupa array' })
  @ArrayMinSize(1, { message: 'Pilih minimal satu siswa' })
  @ArrayMaxSize(SISWA_PRINT_BATCH_LIMIT, {
    message: `Maksimal ${SISWA_PRINT_BATCH_LIMIT} siswa per permintaan data cetak`,
  })
  @Type(() => Number)
  @IsInt({ each: true, message: 'Setiap ID siswa harus berupa bilangan bulat' })
  @Min(1, { each: true, message: 'Setiap ID siswa harus lebih dari nol' })
  ids!: number[];
}
