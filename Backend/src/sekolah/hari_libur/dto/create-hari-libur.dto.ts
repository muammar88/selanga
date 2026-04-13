import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateHariLiburDto {
  @IsNotEmpty({ message: 'Tanggal libur tidak boleh kosong' })
  @IsDateString({}, { message: 'Format tanggal tidak valid' })
  holiday: string;

  @IsOptional()
  @IsString({ message: 'Deskripsi harus berupa string' })
  desc?: string;
}
