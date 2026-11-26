import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreatePaymentSppDto {
  @IsInt({ message: '$property harus berupa angka integer' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  siswa_id: number;

  @IsArray({ message: '$property harus berupa array' })
  @IsInt({
    each: true,
    message: 'Setiap nilai di dalam $property harus berupa angka integer',
  })
  @ArrayNotEmpty({ message: '$property tidak boleh kosong' })
  @ArrayUnique({ message: '$property tidak boleh berisi ID ganda' })
  spp_siswa_ids: number[];

  @IsInt({ message: '$property harus berupa angka bulat' })
  @Min(1, { message: '$property minimal 1 rupiah' })
  amount_paid: number;

  @IsString({ message: '$property harus berupa teks' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  payer_name: string;

  @IsString({ message: '$property harus berupa teks' })
  @IsOptional()
  payment_method?: string;

  @IsBoolean({ message: '$property harus berupa boolean' })
  @IsOptional()
  exact_cash_payment?: boolean;

  @IsString({ message: '$property harus berupa teks' })
  @IsOptional()
  note?: string;
}
