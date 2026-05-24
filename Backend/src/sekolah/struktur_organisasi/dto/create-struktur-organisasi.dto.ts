import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateStrukturOrganisasiDto {
  @IsString({ message: 'Judul jabatan harus berupa teks' })
  @IsNotEmpty({ message: 'Judul jabatan wajib diisi' })
  title!: string;

  @IsNumber({}, { message: 'ID Pegawai harus berupa angka' })
  @IsOptional()
  pegawai_id?: number;

  @IsNumber({}, { message: 'ID Atasan (Parent) harus berupa angka' })
  @IsOptional()
  parent_id?: number;

  @IsNumber({}, { message: 'Urutan (Sort Order) harus berupa angka' })
  @IsOptional()
  sort_order?: number;
}
