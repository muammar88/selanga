import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthService, MobileJwtPayload } from 'src/mobile/auth/auth.service';
import { loadMobileJwtConfig } from 'src/mobile/auth/mobile-auth.config';

@Injectable()
export class JwtMobileStrategy extends PassportStrategy(
  Strategy,
  'jwt-mobile',
) {
  constructor(
    private configService: ConfigService,
    private authService: AuthService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: loadMobileJwtConfig(configService).accessSecret,
    });
  }

  async validate(payload: MobileJwtPayload) {
    if (
      payload.token_type !== 'access' ||
      !(await this.authService.isAccessSessionActive(payload))
    ) {
      throw new UnauthorizedException();
    }

    const pegawai = await this.authService.findPegawaiByTokenIdentity(payload);
    if (!pegawai || pegawai.status_aktif !== 'aktif') {
      throw new UnauthorizedException();
    }

    return {
      id: pegawai.id,
      uuid: pegawai.uuid,
      username: pegawai.username,
      name: pegawai.name,
      role: 'pegawai',
      sekolah_id: pegawai.sekolah_id,
      sekolah_uuid: pegawai.sekolah.uuid,
      user: {
        id: pegawai.id,
        uuid: pegawai.uuid,
        username: pegawai.username,
        name: pegawai.name,
        role: 'pegawai',
      },
      school: {
        id: pegawai.sekolah.id,
        uuid: pegawai.sekolah.uuid,
        name: pegawai.sekolah.name,
        logo: pegawai.sekolah.logo,
        primary_color: pegawai.sekolah.primary_color,
        secondary_color: pegawai.sekolah.secondary_color,
      },
    };
  }
}
