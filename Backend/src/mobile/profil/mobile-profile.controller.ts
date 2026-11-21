import {
  Body,
  Controller,
  Get,
  Header,
  Patch,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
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
import { UpdateMobileProfileDto } from './dto/update-mobile-profile.dto';
import { UpdateMobileProfilePipe } from './pipes/update-mobile-profile.pipe';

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
    return { data: await this.profileService.getProfile(this.scope(user)) };
  }

  @Patch()
  @Header('Cache-Control', 'private, no-store, max-age=0')
  @ApiOperation({
    summary: 'Perbarui nama atau jenis kelamin profil sesi mobile',
  })
  @ApiBody({ type: UpdateMobileProfileDto })
  @ApiOkResponse({
    description:
      'Profil terbaru setelah penyimpanan. Hanya nama dan jenis kelamin yang dapat diubah.',
  })
  async updateProfile(
    @CurrentMobileUser() user: MobileUser,
    @Body(new UpdateMobileProfilePipe()) body: unknown,
  ) {
    if (!user) throw new UnauthorizedException('Sesi mobile tidak valid');
    return {
      message: 'Profil berhasil diperbarui',
      data: await this.profileService.updateProfile(
        this.scope(user),
        body as UpdateMobileProfileDto,
      ),
    };
  }

  private scope(user: MobileUser): MobileProfileIdentity {
    return {
      pegawai_id: user.id,
      sekolah_id: user.sekolah_id,
      sekolah_uuid: user.sekolah_uuid,
    };
  }
}
