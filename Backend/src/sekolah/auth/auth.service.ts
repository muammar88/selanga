import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthDto } from './dto/auth.dto';

interface JwtPayload {
  id: number;
  sekolah_id: number;
  uuid: string;
  role: string;
  username: string;
  name: string;
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  private cleanUrl(url: string | null): string {
    if (!url) return '';
    try {
      // 1. Menghapus protokol (http://, https://) dan trailing slash
      let clean = url.replace(/^https?:\/\//, '').replace(/\/$/, '');

      // 2. Menghapus PORT jika ada (karena cookie domain tidak boleh mengandung port)
      clean = clean.split(':')[0];

      // 3. Mengambil 2 bagian terakhir (misal: sman9abdya.selanga.com -> selanga.com)
      const parts = clean.split('.');
      if (parts.length > 2) {
        return parts.slice(-2).join('.');
      }
      return clean;
    } catch (e) {
      return (url || '').split(':')[0];
    }
  }

  async findOneSekolah(uuid: string, username: string) {
    const school = await this.prisma.sekolah.findUnique({
      where: { username, uuid },
      include: {
        site: true,
      },
    });
    return school && !school.deletion_requested_at ? school : null;
  }

  async findOnePegawai(uuid: string, username: string) {
    return await this.prisma.pegawai.findFirst({
      where: {
        username,
        sekolah: { uuid, deletion_requested_at: null },
        status_aktif: 'aktif',
      },
      include: {
        sekolah: {
          include: {
            site: true,
          },
        },
        userSekolah: {
          include: {
            groupSekolah: true,
          },
        },
      },
    });
  }

  async login(uuid: string, dto: AuthDto) {
    if (dto.role == 'pegawai') {
      const r = await this.findOnePegawai(uuid, dto.username);

      if (!r) {
        throw new NotFoundException(
          `Pegawai dengan Username ${dto.username} tidak ditemukan`,
        );
      }

      if (r.userSekolah.length === 0) {
        throw new UnauthorizedException('Pegawai belum memiliki akses group');
      }

      if (r && (await bcrypt.compare(dto.password, r.password))) {
        const {
          sekolah_id: _si,
          password: _p,
          created_at: _ca,
          updated_at: _ua,
          id: _id,
          sekolah: {
            id: _sid,
            password: _sp,
            subscription_start_at: _ssa,
            subscription_end_at: _sea,
            created_at: _sca,
            updated_at: _sua,
            access_token: _accessToken,
            refresh_token: _refreshToken,
            telegram_bot_token: _telegramBotToken,
            telegram_chat_id: _telegramChatId,
            jwt_secret_sekolah: _jwtSecret,
            jwt_secret_expires_sekolah: _jwtExpires,
            jwt_refresh_secret_sekolah: _jwtRefreshSecret,
            jwt_refresh_secret_expires_sekolah: _jwtRefreshExpires,
            ...sekolah
          },
          ...result
        } = r;
        const payload = {
          id: r.id,
          sekolah_id: r.sekolah_id,
          uuid,
          role: 'pegawai',
          username: r.username,
          name: r.name,
        };

        const jwtSecret = r.sekolah.jwt_secret_sekolah;
        const jwtRefreshSecret = r.sekolah.jwt_refresh_secret_sekolah;

        if (!jwtSecret || jwtSecret.trim().length < 16) {
          throw new InternalServerErrorException(
            'Konfigurasi JWT sekolah belum diatur. Hubungi administrator.',
          );
        }
        if (!jwtRefreshSecret || jwtRefreshSecret.trim().length < 16) {
          throw new InternalServerErrorException(
            'Konfigurasi JWT refresh sekolah belum diatur. Hubungi administrator.',
          );
        }

        const access_token = await this.jwtService.signAsync(payload, {
          secret: jwtSecret,
          expiresIn: (r.sekolah.jwt_secret_expires_sekolah ?? '1d') as any,
        });
        const refresh_token = await this.jwtService.signAsync(payload, {
          secret: jwtRefreshSecret,
          expiresIn: (r.sekolah.jwt_refresh_secret_expires_sekolah ??
            '7d') as any,
        });

        return {
          access_token,
          refresh_token,
          url: this.cleanUrl(r.sekolah.site?.url || null),
          data: {
            ...result,
            sekolah,
          },
        };
      }
    } else if (dto.role == 'admin') {
      const q = await this.findOneSekolah(uuid, dto.username);

      if (!q) {
        throw new NotFoundException(
          `Sekolah dengan Username ${dto.username} tidak ditemukan`,
        );
      }

      if (q && (await bcrypt.compare(dto.password, q.password))) {
        const {
          password,
          created_at,
          updated_at,
          id,
          access_token: _accessToken,
          refresh_token: _refreshToken,
          telegram_bot_token: _telegramBotToken,
          telegram_chat_id: _telegramChatId,
          jwt_secret_sekolah: _jwtSecret,
          jwt_secret_expires_sekolah: _jwtExpires,
          jwt_refresh_secret_sekolah: _jwtRefreshSecret,
          jwt_refresh_secret_expires_sekolah: _jwtRefreshExpires,
          ...result
        } = q;
        const payload = {
          id: q.id,
          sekolah_id: q.id,
          uuid,
          role: 'admin',
          username: q.username,
          name: q.name,
        };

        const adminJwtSecret = q.jwt_secret_sekolah;
        const adminJwtRefreshSecret = q.jwt_refresh_secret_sekolah;

        if (!adminJwtSecret || adminJwtSecret.trim().length < 16) {
          throw new InternalServerErrorException(
            'Konfigurasi JWT admin sekolah belum diatur.',
          );
        }
        if (
          !adminJwtRefreshSecret ||
          adminJwtRefreshSecret.trim().length < 16
        ) {
          throw new InternalServerErrorException(
            'Konfigurasi JWT refresh admin sekolah belum diatur.',
          );
        }

        const access_token = await this.jwtService.signAsync(payload, {
          secret: adminJwtSecret,
          expiresIn: (q.jwt_secret_expires_sekolah ?? '1d') as any,
        });
        const refresh_token = await this.jwtService.signAsync(payload, {
          secret: adminJwtRefreshSecret,
          expiresIn: (q.jwt_refresh_secret_expires_sekolah ?? '7d') as any,
        });

        return {
          access_token,
          refresh_token,
          url: this.cleanUrl(q.site?.url || null),
          data: {
            ...result,
          },
        };
      }
    }

    throw new UnauthorizedException('Proses authentikasi gagal dilakukan');
  }

  async refreshToken(token: string, expectedUuid?: string) {
    try {
      const decoded = this.jwtService.decode(token) as JwtPayload;
      if (
        !decoded ||
        !decoded.uuid ||
        (expectedUuid !== undefined &&
          decoded.uuid.toLowerCase() !== expectedUuid.toLowerCase())
      ) {
        throw new UnauthorizedException('Invalid token payload');
      }

      const sekolah = await this.prisma.sekolah.findUnique({
        where: { uuid: decoded.uuid },
        include: { site: true },
      });

      if (!sekolah || sekolah.deletion_requested_at) {
        throw new UnauthorizedException('Sekolah not found');
      }

      const payloadVerify = await this.jwtService.verifyAsync<JwtPayload>(
        token,
        {
          secret: sekolah.jwt_refresh_secret_sekolah!,
        },
      );

      const payload = {
        id: payloadVerify.id,
        sekolah_id: payloadVerify.sekolah_id,
        uuid: payloadVerify.uuid,
        role: payloadVerify.role,
        username: payloadVerify.username,
        name: payloadVerify.name,
      };

      const access_token = await this.jwtService.signAsync(payload, {
        secret: sekolah.jwt_secret_sekolah as string,
        expiresIn: sekolah.jwt_secret_expires_sekolah as any,
      });
      const refresh_token = await this.jwtService.signAsync(payload, {
        secret: sekolah.jwt_refresh_secret_sekolah as string,
        expiresIn: sekolah.jwt_refresh_secret_expires_sekolah as any,
      });

      return {
        access_token,
        refresh_token,
        url: this.cleanUrl(sekolah.site?.url || null),
        data: {},
      };
    } catch (error: any) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }
}
