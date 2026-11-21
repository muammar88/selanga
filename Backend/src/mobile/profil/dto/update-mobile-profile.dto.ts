import { ApiPropertyOptional } from '@nestjs/swagger';
import { Gender } from '@prisma/client';

export class UpdateMobileProfileDto {
  @ApiPropertyOptional({
    description: 'Nama lengkap pegawai, 1-150 karakter setelah trim.',
    example: 'Nama Pegawai',
    minLength: 1,
    maxLength: 150,
  })
  name?: string;

  @ApiPropertyOptional({
    description: 'Jenis kelamin pegawai sesuai enum Gender.',
    enum: Gender,
    enumName: 'Gender',
  })
  gender?: Gender;
}
