import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class CreatePaymentSppDto {
  @IsNotEmpty({ message: 'ID Siswa tidak boleh kosong' })
  @IsInt()
  siswa_id: number;

  @IsArray()
  @ArrayMinSize(1, { message: 'Pilih minimal satu bulan tagihan untuk dibayar' })
  @IsInt({ each: true })
  @Type(() => Number)
  spp_siswa_ids: number[];

  @IsNotEmpty({ message: 'Nama pembayar (payer) tidak boleh kosong' })
  @IsString()
  payer_name: string;

  @IsNotEmpty({ message: 'Jumlah uang fisik yang dibayarkan tidak boleh kosong' })
  @IsInt()
  @Min(0, { message: 'Jumlah uang bayar tidak boleh negatif' })
  amount_paid: number;

  @IsOptional()
  @IsString()
  payment_method?: string;

  @IsOptional()
  @IsString()
  note?: string;
}
