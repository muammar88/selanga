import {
  Body,
  Controller,
  Param,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { AuthPegawaiService } from './auth_pegawai.service';
import { LoginPegawaiDto } from './dto/login-pegawai.dto';

const isProduction = () => process.env.NODE_ENV === 'production';

@Controller('pegawai/:uuid/auth')
export class AuthPegawaiController {
  constructor(private readonly authPegawaiService: AuthPegawaiService) {}

  private cookieDomain(cleanDomain: string): string | undefined {
    return cleanDomain.includes('.') ? `.${cleanDomain}` : undefined;
  }

  private accessCookieOptions(domain: string | undefined) {
    return {
      httpOnly: true,
      secure: isProduction(),
      sameSite: (isProduction() ? 'strict' : 'lax') as 'strict' | 'lax',
      domain,
      path: '/',
      maxAge: 24 * 60 * 60 * 1000,
    };
  }

  private refreshCookieOptions(domain: string | undefined) {
    return {
      httpOnly: true,
      secure: isProduction(),
      sameSite: (isProduction() ? 'strict' : 'lax') as 'strict' | 'lax',
      domain,
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    };
  }

  @Post('login')
  @UseGuards(ThrottlerGuard)
  async login(
    @Param('uuid') uuid: string,
    @Body() loginPegawaiDto: LoginPegawaiDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authPegawaiService.login(uuid, loginPegawaiDto);

    const domain = this.cookieDomain(result.url);

    // Bersihkan cookie lama untuk mencegah duplikat
    res.clearCookie('token-pegawai', { path: '/', domain });
    res.clearCookie('token-pegawai-refresh', { path: '/', domain });
    res.clearCookie('token-pegawai', { path: '/' });
    res.clearCookie('token-pegawai-refresh', { path: '/' });

    res.cookie(
      'token-pegawai',
      result.access_token,
      this.accessCookieOptions(domain),
    );
    res.cookie(
      'token-pegawai-refresh',
      result.refresh_token,
      this.refreshCookieOptions(domain),
    );

    return {
      message: result.message,
      data: result.data,
    };
  }

  @Post('refresh')
  @UseGuards(ThrottlerGuard)
  async refresh(
    @Param('uuid') uuid: string,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = req.cookies['token-pegawai-refresh'];
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token tidak ditemukan');
    }

    const result = await this.authPegawaiService.refreshToken(refreshToken, uuid);

    const domain = this.cookieDomain(result.url);

    res.cookie(
      'token-pegawai',
      result.access_token,
      this.accessCookieOptions(domain),
    );
    res.cookie(
      'token-pegawai-refresh',
      result.refresh_token,
      this.refreshCookieOptions(domain),
    );

    return { data: result.data };
  }

  @Post('logout')
  async logout(
    @Param('uuid') uuid: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const domain = await this.authPegawaiService.getCookieDomain(uuid);

    for (const name of ['token-pegawai', 'token-pegawai-refresh']) {
      res.clearCookie(name, { path: '/', domain });
      res.clearCookie(name, { path: '/' });
    }

    return { message: 'Logout berhasil' };
  }
}
