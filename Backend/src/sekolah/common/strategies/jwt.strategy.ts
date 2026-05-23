import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthService } from 'src/sekolah/auth/auth.service';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from 'src/prisma/prisma.service';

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
    private prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: (req: any) => {
        let token = null;
        if (req && req.cookies) {
          if (req.originalUrl && req.originalUrl.includes('/pegawai')) {
            token = req.cookies['token-pegawai'] || req.cookies['token-sekolah'];
          } else {
            token = req.cookies['token-sekolah'] || req.cookies['token-pegawai'];
          }
        }
        return token;
      },
      ignoreExpiration: false,
      secretOrKeyProvider: async (request, rawJwtToken, done) => {
        try {
          const jwtService = new JwtService();
          const payload: any = jwtService.decode(rawJwtToken);

          if (!payload || !payload.uuid) {
            return done(new UnauthorizedException('Invalid token payload'), null);
          }

          const sekolah = await this.prisma.sekolah.findUnique({
            where: { uuid: payload.uuid },
          });

          if (!sekolah || !sekolah.jwt_secret_sekolah) {
            return done(
              new UnauthorizedException('Sekolah not found or secret is missing'),
              null,
            );
          }

          done(null, sekolah.jwt_secret_sekolah);
        } catch (err) {
          done(err, null);
        }
      },
    });
  }

  async validate(payload: JwtPayload) {
    if (!payload.uuid || !payload.username) {
      console.log('------1');
      throw new UnauthorizedException();
    }

    let q;

    if (payload.role === 'pegawai') {
      q = await this.authService.findOnePegawai(payload.uuid, payload.username);
    } else if (payload.role === 'admin') {
      q = await this.authService.findOneSekolah(payload.uuid, payload.username);
    } else {
      console.log('------2');
      throw new UnauthorizedException();
    }

    if (!q) {
      console.log('------3');
      throw new UnauthorizedException();
    }

    return {
      id: q.id,
      sekolah_id: payload.role === 'admin' ? q.id : q.sekolah_id,
      uuid: payload.uuid,
      role: payload.role,
      username: q.username,
      name: q.name,
    };
  }
}
