import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreatePhotoDto {
  @IsOptional()
  @IsString({ message: 'Nama foto harus berupa string' })
  photo_name?: string;

  @IsOptional()
  @IsString({ message: 'Deskripsi foto harus berupa string' })
  photo_desc?: string;
}

export class CreateGaleriDto {
  @IsNotEmpty({ message: 'Nama galeri tidak boleh kosong' })
  @IsString({ message: 'Nama galeri harus berupa string' })
  galeri_name: string;

  @IsOptional()
  @IsString({ message: 'Deskripsi galeri harus berupa string' })
  galeri_desc?: string;

  @IsOptional()
  photo_names?: string[] | string;

  @IsOptional()
  photo_descs?: string[] | string;
}
