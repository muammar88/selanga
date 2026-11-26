import { Controller, Get, UseGuards } from '@nestjs/common';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { JwtSekolahAuthGuard, SekolahTenantGuard } from '../common/guards/jwt-auth.guard';
import { JWTPegawaiAuthGuard } from '../common/guards/jwt-pegawai-auth.guard';
import { JabatanService } from './jabatan.service';

@Controller('sekolah/:sekolah_uuid/jabatan')
@UseGuards(JwtSekolahAuthGuard)
export class JabatanController {
  constructor(private readonly jabatanService: JabatanService) {}

  @Get('options')
  async getOptions(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
  ): Promise<{ data: { id: number; name: string | null }[] }> {
    const data = await this.jabatanService.findAllOptions(sekolah_id);
    return data;
  }
}

@Controller('pegawai/:uuid/jabatan')
@UseGuards(JWTPegawaiAuthGuard, SekolahTenantGuard)
export class EmployeeJabatanController {
  constructor(private readonly jabatanService: JabatanService) {}

  @Get('options')
  getOptions(@CurrentSekolah('sekolah_id') sekolahId: number) {
    return this.jabatanService.findAllOptions(sekolahId);
  }
}
