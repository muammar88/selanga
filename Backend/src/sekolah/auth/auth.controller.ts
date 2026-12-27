import {
  BadRequestException,
  Body,
  Controller,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { AuthDto } from './dto/auth.dto';

@Controller('sekolah/:uuid/auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login')
  @UseGuards(ThrottlerGuard)
  async login(
    @Req() req: Request,
    @Body() dto: AuthDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const uuid = req.params['uuid'] as string;
    if (!uuid) {
      throw new BadRequestException('UUID sekolah tidak valid');
    }
    const result = await this.authService.login(uuid, dto);

    const uri = result.url ? `.${result.url}` : undefined;

    // Bersihkan cookie lama untuk mencegah duplikat
    res.clearCookie('token-sekolah', { path: '/', domain: uri });
    res.clearCookie('token-sekolah-refresh', { path: '/', domain: uri });
    res.clearCookie('token-sekolah', { path: '/' });
    res.clearCookie('token-sekolah-refresh', { path: '/' });

    const isProduction = process.env.NODE_ENV === 'production';

    res.cookie('token-sekolah', result.access_token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'strict' : 'lax',
      domain: uri,
      path: '/',
      maxAge: 24 * 60 * 60 * 1000,
    });

    res.cookie('token-sekolah-refresh', result.refresh_token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'strict' : 'lax',
      domain: uri,
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });


    return { 
      url: result.url,
      data: result.data 
    };

  }

  @Post('refresh')
  @UseGuards(ThrottlerGuard)
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {

    const refreshToken = req.cookies['token-sekolah-refresh'];
    if (!refreshToken) {
      throw new BadRequestException('Refresh token tidak ditemukan');
    }

    const result = await this.authService.refreshToken(
      refreshToken,
      req.params['uuid'] as string,
    );

    const isProduction = process.env.NODE_ENV === 'production';

    res.cookie('token-sekolah', result.access_token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'strict' : 'lax',
      domain: result.url ? `.${result.url}` : undefined,
      path: '/',
      maxAge: 24 * 60 * 60 * 1000,
    });

    res.cookie('token-sekolah-refresh', result.refresh_token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'strict' : 'lax',
      domain: result.url ? `.${result.url}` : undefined,
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return { data: result.data };
  }

  @Post('logout')
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const domain = await this.authService.getCookieDomain(
      req.params['uuid'] as string,
    );
    for (const name of ['token-sekolah', 'token-sekolah-refresh']) {
      res.clearCookie(name, { path: '/', domain });
      res.clearCookie(name, { path: '/' });
    }
    return { message: 'Logout berhasil' };
  }
}
