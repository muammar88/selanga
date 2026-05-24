import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateEkstrakulikulerDto {
  @IsString({ message: 'Nama ekstrakurikuler harus berupa teks' })
  @IsNotEmpty({ message: 'Nama ekstrakurikuler wajib diisi' })
  name!: string;

  @IsString({ message: 'Deskripsi harus berupa teks' })
  @IsOptional()
  description?: string;

  @IsString({ message: 'Jadwal harus berupa teks' })
  @IsOptional()
  schedule?: string;

  @IsString({ message: 'Nama pembina harus berupa teks' })
  @IsOptional()
  coach?: string;

  @IsString({ message: 'Gambar harus berupa teks' })
  @IsOptional()
  image?: string;
}
