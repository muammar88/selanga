import { IsInt, IsNotEmpty, IsOptional, Min } from 'class-validator';

export class CreateSppFeeDto {
  @IsNotEmpty({ message: 'Level harus diisi' })
  @IsInt({ message: 'Level harus berupa angka' })
  @Min(1, { message: 'Level tidak boleh negatif' })
  level: number;

  @IsOptional()
  @IsInt({ message: 'Amount harus berupa angka' })
  @Min(0, { message: 'Amount tidak boleh negatif' })
  amount?: number;
}
