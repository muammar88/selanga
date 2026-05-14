import { Body, Controller, Param, Post } from '@nestjs/common';
import { AuthPegawaiService } from './auth_pegawai.service';
import { LoginPegawaiDto } from './dto/login-pegawai.dto';

@Controller('sekolah')
export class AuthPegawaiController {
  constructor(private readonly authPegawaiService: AuthPegawaiService) {}

  @Post(':uuid/login_pegawai')
  async login(
    @Param('uuid') uuid: string,
    @Body() loginPegawaiDto: LoginPegawaiDto,
  ) {
    return this.authPegawaiService.login(uuid, loginPegawaiDto);
  }
}
