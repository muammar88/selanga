import {
  BadRequestException,
  Body,
  Controller,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { AuthDto } from './dto/auth.dto';

@Controller('sekolah/:uuid/auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login')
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

    res.cookie('token-sekolah', result.access_token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      domain: uri,
      path: '/',
    });

    res.cookie('token-sekolah-refresh', result.refresh_token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      domain: uri,
      path: '/',
    });


    return { 
      url: result.url,
      data: result.data 
    };

  }

  @Post('refresh')
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {

    console.log("-----Refresh --1");
    const refreshToken = req.cookies['token-sekolah-refresh'];
    if (!refreshToken) {
      console.log("-----Refresh --2");
      throw new BadRequestException('Refresh token tidak ditemukan');
    }

    console.log("-----Refresh --3");

    const result = await this.authService.refreshToken(refreshToken);

    res.cookie('token-sekolah', result.access_token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      domain: result.url ? `.${result.url}` : undefined,
      path: '/',
    });

    res.cookie('token-sekolah-refresh', result.refresh_token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      domain: result.url ? `.${result.url}` : undefined,
      path: '/',
    });

    return { data: result.data };
  }

  @Post('logout')
  async logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('token-sekolah', { path: '/' });
    res.clearCookie('token-sekolah-refresh', { path: '/' });
    return { message: 'Logout berhasil' };
  }
}
