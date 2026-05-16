import { Body, Controller, Param, Post, Res } from '@nestjs/common';
import { Response } from 'express';
import { AuthPegawaiService } from './auth_pegawai.service';
import { LoginPegawaiDto } from './dto/login-pegawai.dto';

@Controller('sekolah')
export class AuthPegawaiController {
  constructor(private readonly authPegawaiService: AuthPegawaiService) {}

  @Post(':uuid/login_pegawai')
  async login(
    @Param('uuid') uuid: string,
    @Body() loginPegawaiDto: LoginPegawaiDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authPegawaiService.login(uuid, loginPegawaiDto);

    const uri = result.url ? `.${result.url}` : undefined;

    res.cookie('token-pegawai', result.access_token, {
      httpOnly: true,
      secure: false, // Set to true in production with HTTPS
      sameSite: 'lax',
      domain: uri,
      path: '/',
    });

    res.cookie('token-pegawai-refresh', result.refresh_token, {
      httpOnly: true,
      secure: false, // Set to true in production with HTTPS
      sameSite: 'lax',
      domain: uri,
      path: '/',
    });

    return {
      message: result.message,
      data: result.data,
    };
  }
}
