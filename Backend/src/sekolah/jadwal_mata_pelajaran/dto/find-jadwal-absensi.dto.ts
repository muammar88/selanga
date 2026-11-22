import { Type } from 'class-transformer';
import { IsInt, Matches, Min } from 'class-validator';

export class FindJadwalAbsensiDto {
  @Type(() => Number)
  @IsInt({ message: 'Kelas harus berupa bilangan bulat' })
  @Min(1, { message: 'Kelas tidak valid' })
  kelas_id: number;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Tanggal harus menggunakan format YYYY-MM-DD',
  })
  tanggal: string;
}
