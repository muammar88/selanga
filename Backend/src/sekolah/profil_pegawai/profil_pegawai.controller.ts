import { Controller, Get, UseGuards } from '@nestjs/common';
import { SekolahTenantGuard } from '../common/guards/jwt-auth.guard';
import { JWTPegawaiAuthGuard } from '../common/guards/jwt-pegawai-auth.guard';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { ProfilPegawaiService } from './profil_pegawai.service';

@Controller('pegawai/:uuid/profil')
@UseGuards(JWTPegawaiAuthGuard, SekolahTenantGuard)
export class ProfilPegawaiController {
  constructor(private readonly service: ProfilPegawaiService) {}

  @Get()
  async getProfile(
    @CurrentSekolah('id') pegawaiId: number,
    @CurrentSekolah('role') role: string,
  ) {
    const data = await this.service.getProfile(pegawaiId);
    return {
      message: 'Success',
      data: {
        ...data,
        role,
      },
    };
  }
}
