import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-jwt';
import { AuthService } from 'src/sekolah/auth/auth.service';
import { JwtService } from '@nestjs/jwt';
import { MemoryCacheService } from 'src/common/service/memory-cache.service';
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
    private jwtService: JwtService,
    private cacheService: MemoryCacheService,
  ) {
    super({
      jwtFromRequest: (req: any) => {
        let token = null;
        if (req && req.cookies) {
          if (req.authCookieName === 'token-pegawai') {
            token = req.cookies['token-pegawai'];
          } else {
            token = req.cookies['token-sekolah'];
          }
        }
        return token;
      },
      ignoreExpiration: false,
      secretOrKeyProvider: async (request, rawJwtToken, done) => {
        try {
          const payload: any = this.jwtService.decode(rawJwtToken);

          if (
            !payload ||
            typeof payload !== 'object' ||
            !payload.uuid ||
            typeof payload.uuid !== 'string'
          ) {
            return done(new UnauthorizedException('Token tidak valid'), null);
          }

          const cacheKey = `jwt_secret_${payload.uuid}`;
          const cachedSecret = this.cacheService.get<string>(cacheKey);
          
          if (cachedSecret) {
            return done(null, cachedSecret);
          }

          const sekolah = await this.prisma.sekolah.findUnique({
            where: { uuid: payload.uuid },
            select: {
              jwt_secret_sekolah: true,
              deletion_requested_at: true,
            },
          });

          if (!sekolah?.jwt_secret_sekolah || sekolah.deletion_requested_at) {
            return done(
              new UnauthorizedException(
                'Sekolah tidak ditemukan, sedang dihapus, atau secret belum dikonfigurasi',
              ),
              null,
            );
          }

          this.cacheService.set(cacheKey, sekolah.jwt_secret_sekolah, 5 * 60 * 1000);

          done(null, sekolah.jwt_secret_sekolah);
        } catch (err) {
          done(new UnauthorizedException('Autentikasi gagal'), null);
        }
      },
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
      sekolah_id: payload.role === 'admin' ? q.id : q.sekolah_id,
      uuid: payload.uuid,
      role: payload.role,
      username: q.username,
      name: q.name,
    };
  }
}
