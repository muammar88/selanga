import { PartialType } from '@nestjs/swagger';
import { CreateJadwalMataPelajaranDto } from './create-jadwal-mata-pelajaran.dto';

export class UpdateJadwalMataPelajaranDto extends PartialType(
  CreateJadwalMataPelajaranDto,
) {}
