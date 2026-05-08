import { Body, Controller, Post, Req, Res } from '@nestjs/common';
import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { AuthDto } from './dto/auth.dto';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login')
  async login(@Body() dto: AuthDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.login(dto);

    res.cookie('token-admin', result.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      domain: process.env.NODE_ENV === 'production' ? '.selanga.com' : '.selanga.local',
      path: '/',
    });

    res.cookie('token-admin-refresh', result.refresh_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      domain: process.env.NODE_ENV === 'production' ? '.selanga.com' : '.selanga.local',
      path: '/',
    });

    return { data: result.data };
  }

  @Post('refresh')
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = req.cookies['token-admin-refresh'];
    const result = await this.authService.refreshToken(refreshToken);

    res.cookie('token-admin', result.access_token, {
      httpOnly: true,
      domain: process.env.NODE_ENV === 'production' ? '.selanga.com' : '.selanga.local',
      sameSite: 'lax',
      path: '/',
    });

    res.cookie('token-admin-refresh', result.refresh_token, {
      httpOnly: true,
      domain: process.env.NODE_ENV === 'production' ? '.selanga.com' : '.selanga.local',
      sameSite: 'lax',
      path: '/',
    });

    return { data: result.data };
  }

  @Post('logout')
  async logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('token-admin', { path: '/' });
    res.clearCookie('token-admin-refresh', { path: '/' });
    return { message: 'Logout berhasil' };
  }
}
