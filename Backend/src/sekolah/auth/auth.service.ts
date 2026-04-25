import {
  Injectable,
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

  async findOneSekolah(uuid: string, username: string) {
    return await this.prisma.sekolah.findUnique({
      where: { username, uuid },
    });
  }

  async findOnePegawai(uuid: string, username: string) {
    return await this.prisma.pegawai.findFirst({
      where: { username, sekolah: { uuid } },
      include: {
        sekolah: true,
      },
    });
  }
  async login(uuid: string, dto: AuthDto) {
    
    console.log("----0");
    console.log("----0");
    console.log("----0");

    if (dto.role == 'pegawai') {
      const r = await this.findOnePegawai(uuid, dto.username);

      if (!r) {
        throw new NotFoundException(
          `Pegawai dengan Username ${dto.username} tidak ditemukan`,
        );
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

        return {
          data: {
            ...result,
            sekolah,
            access_token: await this.jwtService.signAsync(payload, {
              expiresIn: this.configService.get('JWT_REFRESH_EXPIRES_SEKOLAH'),
            }),
            refresh_token: await this.jwtService.signAsync(payload, {
              secret: this.configService.get('JWT_REFRESH_SECRET_SEKOLAH'),
              expiresIn: this.configService.get('JWT_REFRESH_EXPIRES_SEKOLAH'),
            }),
          },
        };
      }
    } else if (dto.role == 'admin') {
      const q = await this.findOneSekolah(uuid, dto.username);

      console.log("----1");
      console.log(q);
      console.log("----1");

      if (!q) {
        throw new NotFoundException(
          `Sekolah dengan Username ${dto.username} tidak ditemukan`,
        );
      }

      if (q && (await bcrypt.compare(dto.password, q.password))) {
        const { password, created_at, updated_at, id, ...result } = q;
        const payload = {
          id: q.id,
          sekolah_id: q.id,
          uuid,
          role: 'admin',
          username: q.username,
          name: q.name,
        };

        console.log("----2 Payload");
        console.log(payload);
        console.log("----2 Payload");

        return {
          data: {
            ...result,
            access_token: await this.jwtService.signAsync(payload, {
              expiresIn: this.configService.get('JWT_REFRESH_EXPIRES_SEKOLAH'),
            }),
            refresh_token: await this.jwtService.signAsync(payload, {
              secret: this.configService.get('JWT_REFRESH_SECRET_SEKOLAH'),
              expiresIn: this.configService.get('JWT_REFRESH_EXPIRES_SEKOLAH'),
            }),
          },
        };
      }
    }

    throw new UnauthorizedException('Proses authentikasi gagal dilakukan');
  }

  async refreshToken(token: string) {
    try {
      const payloadVerify = await this.jwtService.verifyAsync<JwtPayload>(
        token,
        {
          secret: this.configService.get<string>('JWT_REFRESH_SECRET_SEKOLAH'),
        },
      );

      const payload = {
        id: payloadVerify.id,
        sekolah_id: payloadVerify.sekolah_id,
        role: payloadVerify.role,
        username: payloadVerify.username,
        name: payloadVerify.name,
      };

      return {
        data: {
          access_token: await this.jwtService.signAsync(payload, {
            expiresIn: Number(
              this.configService.get<string>('JWT_EXPIRES_SEKOLAH') ?? 60,
            ),
          }),
          refresh_token: await this.jwtService.signAsync(payload, {
            // secret: this.configService.get('JWT_REFRESH_SECRET_SEKOLAH'),
            expiresIn: this.configService.get('JWT_REFRESH_EXPIRES_SEKOLAH'),
          }),
        },
      };
    } catch (error: any) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }
}
