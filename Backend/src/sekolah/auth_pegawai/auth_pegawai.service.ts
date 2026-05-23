import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service';
import { LoginPegawaiDto } from './dto/login-pegawai.dto';

@Injectable()
export class AuthPegawaiService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  private cleanUrl(url: string | null): string {
    if (!url) return '';
    try {
      let clean = url.replace(/^https?:\/\//, '').replace(/\/$/, '');
      clean = clean.split(':')[0];
      const parts = clean.split('.');
      if (parts.length > 2) {
        return parts.slice(-2).join('.');
      }
      return clean;
    } catch (e) {
      return (url || '').split(':')[0];
    }
  }

  async login(uuid: string, dto: LoginPegawaiDto) {
    const sekolah = await this.prisma.sekolah.findUnique({
      where: { uuid },
      include: { site: true },
    });

    if (!sekolah) {
      throw new NotFoundException('Sekolah tidak ditemukan');
    }

    const pegawai = await this.prisma.pegawai.findFirst({
      where: {
        username: dto.username,
        sekolah_id: sekolah.id,
      },
    });

    if (!pegawai) {
      throw new UnauthorizedException('Username atau password salah');
    }

    // Check if employee is active (assuming status_aktif is an enum or string)
    // Looking at schema: status_aktif StatusAktif (aktif, nonaktif, pensiun)
    if (pegawai.status_aktif !== 'aktif') {
      throw new UnauthorizedException('Akun tidak aktif');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, pegawai.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Username atau password salah');
    }

    const payload = {
      id: pegawai.id,
      sekolah_id: pegawai.sekolah_id,
      uuid: uuid,
      role: 'pegawai',
      username: pegawai.username,
      name: pegawai.name,
    };

    const access_token = await this.jwtService.signAsync(payload, {
      secret: sekolah.jwt_secret_sekolah as string,
      expiresIn: sekolah.jwt_secret_expires_sekolah as any,
    });

    const refresh_token = await this.jwtService.signAsync(payload, {
      secret: sekolah.jwt_refresh_secret_sekolah as string,
      expiresIn: sekolah.jwt_refresh_secret_expires_sekolah as any,
    });

    const { password, refresh_token: _rt, created_at, updated_at, ...result } = pegawai;

    return {
      message: 'Login berhasil',
      access_token,
      refresh_token,
      url: this.cleanUrl(sekolah.site?.url || null),
      data: result,
    };
  }

  async refreshToken(token: string) {
    try {
      const decoded = this.jwtService.decode(token) as any;
      if (!decoded || !decoded.uuid) {
        throw new UnauthorizedException('Invalid token payload');
      }

      const sekolah = await this.prisma.sekolah.findUnique({
        where: { uuid: decoded.uuid },
        include: { site: true },
      });

      if (!sekolah) {
        throw new UnauthorizedException('Sekolah not found');
      }

      const payloadVerify = await this.jwtService.verifyAsync<any>(
        token,
        {
          secret: sekolah.jwt_refresh_secret_sekolah!,
        },
      );

      const pegawai = await this.prisma.pegawai.findUnique({
        where: { id: payloadVerify.id },
      });

      if (!pegawai || pegawai.status_aktif !== 'aktif') {
        throw new UnauthorizedException('Pegawai tidak ditemukan atau tidak aktif');
      }

      const payload = {
        id: pegawai.id,
        sekolah_id: pegawai.sekolah_id,
        uuid: payloadVerify.uuid,
        role: 'pegawai',
        username: pegawai.username,
        name: pegawai.name,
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
