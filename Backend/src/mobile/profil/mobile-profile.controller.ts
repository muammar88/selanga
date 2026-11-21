import {
  Controller,
  Get,
  Header,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentMobileUser } from '../common/decorators/current-mobile-user.decorator';
import { JwtMobileAuthGuard } from '../common/guards/jwt-auth.guard';
import {
  MobileProfileIdentity,
  MobileProfileService,
} from './mobile-profile.service';

type MobileUser = {
  id: number;
  sekolah_id: number;
  sekolah_uuid: string;
};

@ApiTags('Mobile Profil')
@ApiBearerAuth()
@ApiParam({ name: 'uuid', description: 'UUID sekolah pada sesi mobile' })
@Controller('mobile/:uuid/profil')
@UseGuards(JwtMobileAuthGuard)
export class MobileProfileController {
  constructor(private readonly profileService: MobileProfileService) {}

  @Get()
  @Header('Cache-Control', 'private, no-store, max-age=0')
  @ApiOperation({
    summary: 'Profil terbaru pegawai dari database untuk sesi mobile',
  })
  @ApiOkResponse({
    description:
      'Profil akun sendiri. Field kontak yang tidak tersedia pada schema bernilai null.',
  })
  async getProfile(@CurrentMobileUser() user: MobileUser) {
    if (!user) throw new UnauthorizedException('Sesi mobile tidak valid');
    const identity: MobileProfileIdentity = {
      pegawai_id: user.id,
      sekolah_id: user.sekolah_id,
      sekolah_uuid: user.sekolah_uuid,
    };
    return { data: await this.profileService.getProfile(identity) };
  }
}
