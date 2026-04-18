import { PartialType } from '@nestjs/swagger';
import { CreateJadwalMataPelajaranDto } from './create-jadwal_mata_pelajaran.dto';

export class UpdateJadwalMataPelajaranDto extends PartialType(
  CreateJadwalMataPelajaranDto,
) {}
