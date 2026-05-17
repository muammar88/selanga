import { Controller, Get, UseGuards } from '@nestjs/common';
import { JWTPegawaiAuthGuard } from '../common/guards/jwt-pegawai-auth.guard';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { ProfilPegawaiService } from './profil_pegawai.service';

@Controller('sekolah/:uuid/pegawai/profil')
@UseGuards(JWTPegawaiAuthGuard)
export class ProfilPegawaiController {
  constructor(private readonly service: ProfilPegawaiService) {}

  @Get()
  async getProfile(@CurrentSekolah('id') pegawaiId: number) {
    const data = await this.service.getProfile(pegawaiId);
    return {
      message: 'Success',
      data,
    };
  }
}
