import { IsNotEmpty, IsString, IsBoolean, IsOptional } from 'class-validator';

export class CreateFaqDto {
  @IsString({ message: 'Pertanyaan harus berupa teks' })
  @IsNotEmpty({ message: 'Pertanyaan tidak boleh kosong' })
  question!: string;

  @IsString({ message: 'Jawaban harus berupa teks' })
  @IsNotEmpty({ message: 'Jawaban tidak boleh kosong' })
  answer!: string;

  @IsBoolean({ message: 'Status buka/tutup harus berupa boolean' })
  @IsOptional()
  is_open?: boolean;
}
