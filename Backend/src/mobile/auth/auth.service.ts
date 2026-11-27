import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { createHash, randomUUID, timingSafeEqual } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthDto } from './dto/auth.dto';
import { loadMobileJwtConfig } from './mobile-auth.config';

export interface MobileJwtPayload {
  user_id: number;
  user_uuid: string;
  school_id: number;
  school_uuid: string;
  username: string;
  name: string;
  token_type: 'access' | 'refresh';
  jti: string;
}

export interface SafeSchool {
  id: number;
  uuid: string;
  name: string | null;
  logo: string | null;
  primary_color: string | null;
  secondary_color: string | null;
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async login(uuid: string, dto: AuthDto) {
    try {
      const school = await this.prisma.sekolah.findUnique({
        where: { uuid },
        select: {
          id: true,
          uuid: true,
          name: true,
          logo: true,
          primary_color: true,
          secondary_color: true,
          deletion_requested_at: true,
        },
      });

      const pegawai = school
        ? await this.prisma.pegawai.findFirst({
            where: {
              username: dto.username,
              sekolah_id: school.id,
              sekolah: { deletion_requested_at: null },
            },
            select: {
              id: true,
              uuid: true,
              username: true,
              name: true,
              password: true,
              status_aktif: true,
            },
          })
        : null;

      const passwordMatches =
        pegawai == null
          ? false
          : await bcrypt.compare(dto.password, pegawai.password);

      if (
        !school ||
        school.deletion_requested_at ||
        !pegawai ||
        pegawai.status_aktif !== 'aktif' ||
        !passwordMatches
      ) {
        throw new UnauthorizedException('Username atau password salah');
      }

      const tokens = await this.issueTokenPair(
        pegawai.id,
        pegawai.uuid,
        school.id,
        school.uuid,
        pegawai.username,
        pegawai.name ?? '',
      );

      // Setiap login perangkat membuat baris sesi independen. Tidak menyentuh
      // Pegawai.refresh_token karena kolom tersebut tetap dimiliki sesi web.
      await this.prisma.mobileSession.create({
        data: {
          pegawai_id: pegawai.id,
          sekolah_id: school.id,
          jti: tokens.sessionJti,
          refresh_token_hash: hashToken(tokens.refreshToken),
          expires_at: tokens.refreshExpiresAt,
        },
      });

      return {
        message: 'Login berhasil',
        data: {
          user: {
            id: pegawai.id,
            uuid: pegawai.uuid,
            username: pegawai.username,
            name: pegawai.name,
          },
          school: toSafeSchool(school),
          access_token: tokens.accessToken,
          refresh_token: tokens.refreshToken,
          access_token_expires_at: tokens.accessExpiresAt.toISOString(),
        },
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(
        'Login belum dapat diproses. Silakan coba lagi.',
      );
    }
  }

  async findPegawaiByTokenIdentity(payload: MobileJwtPayload) {
    if (
      !Number.isInteger(payload.user_id) ||
      !payload.user_uuid ||
      !Number.isInteger(payload.school_id) ||
      !payload.school_uuid ||
      !payload.username
    ) {
      return null;
    }

    return this.prisma.pegawai.findFirst({
      where: {
        id: payload.user_id,
        uuid: payload.user_uuid,
        sekolah_id: payload.school_id,
        username: payload.username,
        sekolah: {
          uuid: payload.school_uuid,
          deletion_requested_at: null,
        },
      },
      select: {
        id: true,
        uuid: true,
        username: true,
        name: true,
        status_aktif: true,
        sekolah_id: true,
        sekolah: {
          select: {
            id: true,
            uuid: true,
            name: true,
            logo: true,
            primary_color: true,
            secondary_color: true,
          },
        },
      },
    });
  }

  async isAccessSessionActive(payload: MobileJwtPayload): Promise<boolean> {
    if (
      payload.token_type !== 'access' ||
      !payload.jti ||
      !Number.isInteger(payload.user_id) ||
      !Number.isInteger(payload.school_id)
    ) {
      return false;
    }

    const session = await this.prisma.mobileSession.findFirst({
      where: {
        jti: payload.jti,
        pegawai_id: payload.user_id,
        sekolah_id: payload.school_id,
        revoked_at: null,
        expires_at: { gt: new Date() },
      },
      select: { id: true },
    });
    return session != null;
  }

  async refreshToken(uuid: string, refreshToken: string) {
    try {
      const config = loadMobileJwtConfig(this.configService);
      const payload = await this.jwtService.verifyAsync<MobileJwtPayload>(
        refreshToken,
        { secret: config.refreshSecret },
      );
      this.assertRefreshIdentity(uuid, payload);

      const session = await this.prisma.mobileSession.findUnique({
        where: { jti: payload.jti },
        select: {
          id: true,
          pegawai_id: true,
          sekolah_id: true,
          jti: true,
          refresh_token_hash: true,
          expires_at: true,
          revoked_at: true,
        },
      });
      if (
        !session ||
        session.revoked_at != null ||
        session.expires_at <= new Date() ||
        session.pegawai_id !== payload.user_id ||
        session.sekolah_id !== payload.school_id ||
        !safeHashEquals(session.refresh_token_hash, refreshToken)
      ) {
        throw new UnauthorizedException('Sesi sudah tidak berlaku');
      }

      const pegawai = await this.findPegawaiByTokenIdentity(payload);
      if (!pegawai || pegawai.status_aktif !== 'aktif') {
        throw new UnauthorizedException('Sesi tidak valid');
      }

      const tokens = await this.issueTokenPair(
        pegawai.id,
        pegawai.uuid,
        pegawai.sekolah.id,
        pegawai.sekolah.uuid,
        pegawai.username,
        pegawai.name ?? '',
      );

      // CAS pada jti dan hash lama memastikan hanya satu request paralel yang
      // dapat merotasi sesi yang sama.
      const rotated = await this.prisma.mobileSession.updateMany({
        where: {
          id: session.id,
          jti: session.jti,
          refresh_token_hash: session.refresh_token_hash,
          revoked_at: null,
          expires_at: { gt: new Date() },
        },
        data: {
          jti: tokens.sessionJti,
          refresh_token_hash: hashToken(tokens.refreshToken),
          expires_at: tokens.refreshExpiresAt,
        },
      });
      if (rotated.count !== 1) {
        throw new UnauthorizedException('Sesi sudah tidak berlaku');
      }

      return {
        message: 'Sesi diperbarui',
        data: {
          user: {
            id: pegawai.id,
            uuid: pegawai.uuid,
            username: pegawai.username,
            name: pegawai.name,
          },
          school: toSafeSchool(pegawai.sekolah),
          access_token: tokens.accessToken,
          refresh_token: tokens.refreshToken,
          access_token_expires_at: tokens.accessExpiresAt.toISOString(),
        },
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new UnauthorizedException('Sesi sudah tidak berlaku');
    }
  }

  async logout(uuid: string, userId: number, refreshToken: string) {
    try {
      const config = loadMobileJwtConfig(this.configService);
      const payload = await this.jwtService.verifyAsync<MobileJwtPayload>(
        refreshToken,
        { secret: config.refreshSecret },
      );
      this.assertRefreshIdentity(uuid, payload);
      if (payload.user_id !== userId) {
        throw new UnauthorizedException('Sesi tidak valid');
      }

      const revoked = await this.prisma.mobileSession.updateMany({
        where: {
          jti: payload.jti,
          pegawai_id: userId,
          sekolah_id: payload.school_id,
          refresh_token_hash: hashToken(refreshToken),
          revoked_at: null,
        },
        data: { revoked_at: new Date() },
      });
      if (revoked.count !== 1) {
        throw new UnauthorizedException('Sesi tidak valid');
      }

      return {
        message: 'Logout berhasil',
        data: { revoked: true },
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new UnauthorizedException('Sesi tidak valid');
    }
  }

  private async issueTokenPair(
    userId: number,
    userUuid: string,
    schoolId: number,
    schoolUuid: string,
    username: string,
    name: string,
  ) {
    const config = loadMobileJwtConfig(this.configService);
    const sessionJti = randomUUID();
    const basePayload = {
      user_id: userId,
      user_uuid: userUuid,
      school_id: schoolId,
      school_uuid: schoolUuid,
      username,
      name,
      jti: sessionJti,
    };
    const accessToken = await this.jwtService.signAsync(
      { ...basePayload, token_type: 'access' } satisfies MobileJwtPayload,
      {
        secret: config.accessSecret,
        expiresIn: config.accessExpiresIn as never,
      },
    );
    const refreshToken = await this.jwtService.signAsync(
      { ...basePayload, token_type: 'refresh' } satisfies MobileJwtPayload,
      {
        secret: config.refreshSecret,
        expiresIn: config.refreshExpiresIn as never,
      },
    );
    const access = this.decodeExpiry(accessToken);
    const refresh = this.decodeExpiry(refreshToken);

    return {
      sessionJti,
      accessToken,
      refreshToken,
      accessExpiresAt: access,
      refreshExpiresAt: refresh,
    };
  }

  private decodeExpiry(token: string): Date {
    const decoded = this.jwtService.decode<{ exp?: number }>(token);
    if (!decoded?.exp) {
      throw new InternalServerErrorException(
        'Masa berlaku token tidak dapat ditentukan.',
      );
    }
    return new Date(decoded.exp * 1000);
  }

  private assertRefreshIdentity(
    routeSchoolUuid: string,
    payload: MobileJwtPayload,
  ) {
    if (
      payload.token_type !== 'refresh' ||
      !payload.jti ||
      payload.school_uuid !== routeSchoolUuid
    ) {
      throw new UnauthorizedException('Sesi tidak valid');
    }
  }
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function safeHashEquals(storedHash: string, token: string): boolean {
  const candidate = Buffer.from(hashToken(token), 'utf8');
  const stored = Buffer.from(storedHash, 'utf8');
  return (
    candidate.length === stored.length && timingSafeEqual(candidate, stored)
  );
}

function toSafeSchool(school: SafeSchool): SafeSchool {
  return {
    id: school.id,
    uuid: school.uuid,
    name: school.name,
    logo: school.logo,
    primary_color: school.primary_color,
    secondary_color: school.secondary_color,
  };
}
