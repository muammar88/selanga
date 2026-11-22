import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class AssignJadwalTahunAjaranDto {
  @Type(() => Number)
  @IsInt({ message: 'Tahun ajaran harus berupa bilangan bulat' })
  @Min(1, { message: 'Tahun ajaran tidak valid' })
  tahun_ajaran_id: number;
}
