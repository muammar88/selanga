import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthService } from 'src/sekolah/auth/auth.service';

interface JwtPayload {
  id: number;
  uuid: string;
  role: string;
  username: string;
  name: string;
}

@Injectable()
export class JwtSekolahStrategy extends PassportStrategy(
  Strategy,
  'jwt-sekolah',
) {
  constructor(
    private configService: ConfigService,
    private authService: AuthService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET_SEKOLAH'),
    });
  }

  async validate(payload: JwtPayload) {
    if (!payload.uuid || !payload.username) {
      throw new UnauthorizedException();
    }

    let q;

    if (payload.role === 'pegawai') {
      q = await this.authService.findOnePegawai(payload.uuid, payload.username);
    } else if (payload.role === 'admin') {
      q = await this.authService.findOneSekolah(payload.uuid, payload.username);
    } else {
      throw new UnauthorizedException();
    }

    if (!q) {
      throw new UnauthorizedException();
    }

    return {
      id: q.id,
      sekolah_id: payload.role === 'admin' ? q.id : (q as any).sekolah_id,
      uuid: payload.uuid,
      role: payload.role,
      username: q.username,
      name: q.name,
    };
  }
}
