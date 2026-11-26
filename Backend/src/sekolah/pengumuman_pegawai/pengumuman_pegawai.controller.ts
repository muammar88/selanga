import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { StatusPengumuman } from '@prisma/client';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { SekolahTenantGuard } from '../common/guards/jwt-auth.guard';
import { JWTPegawaiAuthGuard } from '../common/guards/jwt-pegawai-auth.guard';
import { PengumumanPegawaiService } from './pengumuman_pegawai.service';

@Controller('pegawai/:uuid/pengumuman')
@UseGuards(JWTPegawaiAuthGuard, SekolahTenantGuard)
export class PengumumanPegawaiController {
  constructor(private readonly service: PengumumanPegawaiService) {}

  @Get()
  findAll(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query('search') search?: string,
    @Query('status') status?: StatusPengumuman,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.service.findAll(
      sekolah_id,
      search,
      status,
      page,
      limit,
    );
  }
}
