import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  InternalServerErrorException,
  HttpException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthDto } from './dto/auth.dto';

interface JwtPayload {
  id: number;
  uuid: string;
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

  // async login(uuid: string, dto: AuthDto) {
  //   const pegawai = await this.findOnePegawai(uuid, dto.username);

  //   if (!pegawai) {
  //     throw new NotFoundException(
  //       `Pegawai dengan Username ${dto.username} tidak ditemukan`,
  //     );
  //   }

  //   if (pegawai && (await bcrypt.compare(dto.password, pegawai.password))) {
  //     const {
  //       password: _p,
  //       created_at: _ca,
  //       updated_at: _ua,
  //       id: _id,
  //       sekolah: {
  //         id: _sid,
  //         password: _sp,
  //         subscription_start_at: _ssa,
  //         subscription_end_at: _sea,
  //         created_at: _sca,
  //         updated_at: _sua,
  //         meta: _meta,
  //         ...sekolah
  //       },
  //       ...result
  //     } = pegawai;
  //     const payload: JwtPayload = {
  //       id: pegawai.id,
  //       uuid,
  //       username: pegawai.username,
  //       name: pegawai.name || '',
  //     };

  //     return {
  //       data: {
  //         ...result,
  //         sekolah,
  //         access_token: await this.jwtService.signAsync(payload),
  //         refresh_token: await this.jwtService.signAsync(payload, {
  //           secret: this.configService.get('JWT_REFRESH_SECRET_MOBILE'),
  //           expiresIn: this.configService.get('JWT_REFRESH_EXPIRES_MOBILE'),
  //         }),
  //       },
  //     };
  //   }

  //   throw new UnauthorizedException('Proses authentikasi gagal dilakukan');
  // }

  async login(uuid: string, dto: AuthDto) {
    try {
      const pegawai = await this.findOnePegawai(uuid, dto.username);

      if (!pegawai) {
        throw new NotFoundException(
          `Pegawai dengan Username ${dto.username} tidak ditemukan`,
        );
      }

      const isMatch = await bcrypt.compare(dto.password, pegawai.password);

      if (!isMatch) {
        throw new UnauthorizedException('Password salah');
      }

      const {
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
          meta: _meta,
          ...sekolah
        },
        ...result
      } = pegawai;

      const payload: JwtPayload = {
        id: pegawai.id,
        uuid,
        username: pegawai.username,
        name: pegawai.name || '',
      };

      return {
        data: {
          ...result,
          sekolah,
          access_token: await this.jwtService.signAsync(payload),
          refresh_token: await this.jwtService.signAsync(payload, {
            secret: this.configService.get('JWT_REFRESH_SECRET_MOBILE'),
            expiresIn: this.configService.get('JWT_REFRESH_EXPIRES_MOBILE'),
          }),
        },
      };
    } catch (error) {
      // 👇 ini penting untuk lihat error asli di console
      console.error('[LOGIN ERROR]', error);

      // kalau error sudah punya status HTTP, lempar ulang
      if (error instanceof HttpException) {
        throw error;
      }

      // fallback kalau error tidak ter-handle
      throw new InternalServerErrorException(
        error?.message || 'Terjadi kesalahan pada proses login',
      );
    }
  }

  async findOnePegawai(uuid: string, username: string) {
    return await this.prisma.pegawai.findFirst({
      where: { username, sekolah: { uuid } },
      include: {
        sekolah: true,
      },
    });
  }

  async refreshToken(token: string) {
    try {
      const payloadVerify = await this.jwtService.verifyAsync<JwtPayload>(
        token,
        {
          secret: this.configService.get<string>('JWT_REFRESH_SECRET_MOBILE'),
        },
      );

      const payload = {
        id: payloadVerify.id,
        uuid: payloadVerify.uuid,
        username: payloadVerify.username,
        name: payloadVerify.name,
      };

      return {
        data: {
          access_token: await this.jwtService.signAsync(payload, {
            expiresIn: Number(
              this.configService.get<string>('JWT_EXPIRES_MOBILE') ?? 6000,
            ),
          }),
          refresh_token: await this.jwtService.signAsync(payload, {
            secret: this.configService.get('JWT_REFRESH_SECRET_MOBILE'),
            expiresIn: this.configService.get('JWT_REFRESH_EXPIRES_MOBILE'),
          }),
        },
      };
    } catch (error: any) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }
}
