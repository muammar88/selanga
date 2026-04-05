import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthService } from 'src/mobile/auth/auth.service';

interface JwtPayload {
  id: number;
  uuid: string;
  username: string;
  name: string;
}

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
      secretOrKey: configService.get<string>('JWT_SECRET_MOBILE'),
    });
  }

  async validate(payload: JwtPayload) {
    if (!payload.uuid || !payload.username) {
      throw new UnauthorizedException();
    }

    const pegawai = await this.authService.findOnePegawai(
      payload.uuid,
      payload.username,
    );

    if (!pegawai) {
      throw new UnauthorizedException();
    }

    return {
      id: pegawai.id,
      uuid: payload.uuid,
      username: pegawai.username,
      name: pegawai.name,
    };
  }
}
