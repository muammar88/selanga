import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateJadwalMataPelajaranDto } from './create-jadwal-mata-pelajaran.dto';

export class UpdateJadwalMataPelajaranDto extends PartialType(
  OmitType(CreateJadwalMataPelajaranDto, [
    'tahun_ajaran_id',
    'kelas_id',
  ] as const),
) {}
