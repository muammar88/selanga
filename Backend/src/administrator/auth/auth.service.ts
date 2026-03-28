import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthDto } from './dto/auth.dto';
import { UserService } from 'src/administrator/user/user.service';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

interface JwtPayload {
  id: number;
  username: string;
  fullname: string;
}

@Injectable()
export class AuthService {
  constructor(
    private userService: UserService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}
  async login(dto: AuthDto) {
    const user = await this.userService.findOneByUsername(dto.username);
    if (user && (await bcrypt.compare(dto.password, user.password))) {
      const { password, created_at, updated_at, id, ...result } = user;
      const payload = {
        id: user.id,
        username: user.username,
        fullname: user.fullname,
      };

      return {
        data: {
          ...result,
          access_token: await this.jwtService.signAsync(payload),
          refresh_token: await this.jwtService.signAsync(payload, {
            secret: this.configService.get('JWT_REFRESH_SECRET'),
            expiresIn: this.configService.get('JWT_REFRESH_EXPIRES'),
          }),
        },
      };
    }

    throw new UnauthorizedException('Proses authentikasi gagal dilakukan');
  }

  async refreshToken(token: string) {
    try {
      const payloadVerify = await this.jwtService.verifyAsync<JwtPayload>(
        token,
        {
          secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
        },
      );

      const payload = {
        id: payloadVerify.id,
        username: payloadVerify.username,
        fullname: payloadVerify.fullname,
      };

      return {
        data: {
          access_token: await this.jwtService.signAsync(payload, {
            expiresIn: Number(
              this.configService.get<string>('JWT_EXPIRES') ?? 60,
            ),
          }),
          refresh_token: await this.jwtService.signAsync(payload, {
            secret: this.configService.get('JWT_REFRESH_SECRET'),
            expiresIn: this.configService.get('JWT_REFRESH_EXPIRES'),
          }),
        },
      };

      throw new UnauthorizedException('Proses authentikasi gagal dilakukan');
    } catch (error: any) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }
}
